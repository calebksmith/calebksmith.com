import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Material,
} from "three";

import { EDGE, PLATE } from "../places";
import { paint } from "./palette";

/**
 * The map's materials: one lit, for everything solid, and a few flat ones for
 * the parts that glow.
 *
 * All of them share a small addition to three.js's own shaders. An area you
 * aren't in fades toward the page color by where each point stands on the map,
 * and the whole picture can lose its color for the version before AI. Doing
 * that per point costs nothing extra to draw, where fading objects one by one
 * would undo the bake.
 */
export type Look = {
  /** The page behind the map, which faded areas mix toward. */
  page: { value: Color };
  /** How visible each area is: x pipeline, y features, z studio. */
  visible: { value: Vector3 };
  /** 1 in full color, near 0 for the version before AI. */
  color: { value: number };
};

export const createLook = (): Look => ({
  page: { value: new Color() },
  visible: { value: new Vector3(1, 1, 1) },
  color: { value: 1 },
});

const f = (n: number) => n.toFixed(2);

const VERTEX_TOP = /* glsl */ `
varying vec3 vSpot;
#ifdef MAP_GLOW
  attribute vec3 glow;
  varying vec3 vGlow;
#endif
`;

const VERTEX = /* glsl */ `
#ifdef USE_INSTANCING
  vSpot = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
  vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
#ifdef MAP_GLOW
  vGlow = glow;
#endif
`;

const FRAGMENT_TOP = /* glsl */ `
varying vec3 vSpot;
uniform vec3 mapPage;
uniform vec3 mapVisible;
uniform float mapColor;
#ifdef MAP_GLOW
  varying vec3 vGlow;
#endif
`;

/** The truck arrives over the back edge, so nothing shows beyond it. */
const FRAGMENT_CUT = /* glsl */ `
#ifdef MAP_CUT
  if (vSpot.z < ${f(-PLATE.depth / 2)}) discard;
#endif
`;

const FRAGMENT = /* glsl */ `
{
  float front = smoothstep(${f(EDGE.front - 0.4)}, ${f(EDGE.front + 0.4)}, vSpot.z);
  float side = (1.0 - front) * smoothstep(${f(EDGE.side - 0.4)}, ${f(EDGE.side + 0.4)}, vSpot.x);
  float seen = dot(vec3(1.0 - front - side, front, side), mapVisible);
  float grey = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor.rgb = mix(vec3(grey), gl_FragColor.rgb, mapColor);
  gl_FragColor.rgb = mix(mapPage, gl_FragColor.rgb, seen);
}
`;

type Define = "MAP_GLOW" | "MAP_CUT";

function onMap<M extends Material>(
  material: M,
  look: Look,
  ...defines: Define[]
): M {
  for (const name of defines) {
    material.defines = { ...material.defines, [name]: "" };
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.mapPage = look.page;
    shader.uniforms.mapVisible = look.visible;
    shader.uniforms.mapColor = look.color;
    shader.vertexShader =
      VERTEX_TOP +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `${VERTEX}\n#include <project_vertex>`,
      );
    shader.fragmentShader =
      FRAGMENT_TOP +
      shader.fragmentShader
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>\n${FRAGMENT_CUT}`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n#ifdef MAP_GLOW\n  totalEmissiveRadiance += vGlow;\n#endif",
        )
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>\n${FRAGMENT}`,
        );
  };
  // Every patched material shares one patch, so programs can be reused.
  material.customProgramCacheKey = () => "map";
  return material;
}

/** Draws into a small canvas, for the few surfaces with a gradient. */
function texture(
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (pen) draw(pen);
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  return made;
}

function band(width: number, stops: readonly [at: number, color: string][]) {
  const made = texture(width, 4, (pen) => {
    const gradient = pen.createLinearGradient(0, 0, width, 0);
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    pen.fillStyle = gradient;
    pen.fillRect(0, 0, width, 4);
  });
  made.wrapS = RepeatWrapping;
  return made;
}

/** The glow under an AI step: the two sources' colors, side by side. */
function poolTexture() {
  return texture(256, 256, (pen) => {
    for (const [x, rgb] of [
      [0.31, "20,155,240"],
      [0.69, "226,118,79"],
    ] as const) {
      const middle = 256 * x;
      const gradient = pen.createRadialGradient(
        middle,
        128,
        0,
        middle,
        128,
        79,
      );
      gradient.addColorStop(0, `rgba(${rgb},1)`);
      gradient.addColorStop(0.45, `rgba(${rgb},.6)`);
      gradient.addColorStop(1, `rgba(${rgb},0)`);
      pen.fillStyle = gradient;
      pen.fillRect(0, 0, 256, 256);
    }
  });
}

export function createMaterials(look: Look) {
  const pale = [paint.vimuiSpark, paint.lamp] as const;
  const flow = band(256, [
    [0, paint.vimui],
    [0.17, pale[0]],
    [0.33, pale[1]],
    [0.5, paint.agents],
    [0.67, pale[1]],
    [0.83, pale[0]],
    [1, paint.vimui],
  ]);
  // The same colors without the pale steps, so thin rails hold up against the
  // light floor.
  const rails = band(512, [
    [0, paint.vimui],
    [0.26, paint.vimui],
    [0.42, paint.hat],
    [0.58, paint.agents],
    [0.78, paint.agents],
    [0.9, paint.hat],
    [1, paint.vimui],
  ]);

  const solid = () =>
    new MeshLambertMaterial({ vertexColors: true, flatShading: true });

  return {
    solid: onMap(solid(), look, "MAP_GLOW"),
    /** The same, for what moves: it's cut off at the map's back edge. */
    moving: onMap(solid(), look, "MAP_GLOW", "MAP_CUT"),
    clear: onMap(
      new MeshLambertMaterial({
        vertexColors: true,
        flatShading: true,
        side: DoubleSide,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
      look,
      "MAP_GLOW",
    ),
    flow: onMap(new MeshBasicMaterial({ map: flow }), look),
    rails: onMap(new MeshBasicMaterial({ map: rails }), look),
    pool: onMap(
      new MeshBasicMaterial({
        map: poolTexture(),
        transparent: true,
        depthWrite: false,
      }),
      look,
    ),
    curtain: onMap(
      new MeshBasicMaterial({
        color: paint.curtain,
        transparent: true,
        opacity: 0.28,
        side: DoubleSide,
        depthWrite: false,
      }),
      look,
    ),
    chevrons: onMap(new MeshBasicMaterial({ color: paint.chevron }), look),
  };
}

export type Materials = ReturnType<typeof createMaterials>;
