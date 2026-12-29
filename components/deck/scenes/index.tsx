import type { Messages } from "@/lib/i18n/messages";

import { AwardPrize } from "./award-prize";
import { BuildProvider } from "./build";
import { ChallengeTypes } from "./challenge-types";
import { CrewMeeting } from "./crew-meeting";
import { ChosenFeature, DesignGate } from "./design-gate";
import { DeskBreak } from "./desk-break";
import { EditOnce } from "./edit-once";
import { FeatureBrief } from "./feature-brief";
import { FindAndShare } from "./find-and-share";
import { Bookmarks, QuickFix, ShareBar } from "./impact-marks";
import { MismatchedCards } from "./mismatched-cards";
import { PlaylistCard, PlaylistProvider } from "./playlist";
import { SearchRetest } from "./search-retest";
import { SignInWall } from "./sign-in-wall";
import { TeamRace } from "./team-race";
import { ReviewWords, UxReview } from "./ux-review";

/**
 * The moving pictures a case study can use, by the name it writes in MDX.
 * Their words come from the dictionary, so the MDX only says which one.
 */
export function scenesWith(copy: Messages["scenes"]) {
  return {
    CrewMeeting: () => <CrewMeeting copy={copy.crewMeeting} />,
    DeskBreak: () => <DeskBreak copy={copy.desk} />,
    TeamRace: () => <TeamRace copy={copy.race} />,
    AwardPrize: () => <AwardPrize copy={copy.prize} />,
    ChallengeTypes: () => <ChallengeTypes copy={copy.challengeTypes} />,

    PlaylistProvider,
    PlaylistCard: () => <PlaylistCard copy={copy.playlist} />,
    SignInWall: () => <SignInWall copy={copy.signInWall} />,
    FindAndShare: () => (
      <FindAndShare
        copy={copy.findAndShare}
        places={copy.places}
        playlist={copy.playlist}
      />
    ),
    EditOnce: () => (
      <EditOnce
        copy={copy.editOnce}
        places={copy.places}
        playlist={copy.playlist}
      />
    ),
    SearchRetest: () => (
      <SearchRetest copy={copy.searchRetest} videos={copy.playlist.videos} />
    ),
    Bookmarks,
    ShareBar,
    QuickFix: () => <QuickFix {...copy.quickFix} />,

    MismatchedCards: () => <MismatchedCards copy={copy.mismatched} />,
    BuildProvider,
    FeatureBrief: () => <FeatureBrief copy={copy.build} />,
    ChosenFeature: () => <ChosenFeature copy={copy.build} />,
    DesignGate: () => <DesignGate copy={copy.build} />,
    ReviewWords: () => <ReviewWords copy={copy.build} />,
    UxReview: () => <UxReview copy={copy.build} />,
  };
}
