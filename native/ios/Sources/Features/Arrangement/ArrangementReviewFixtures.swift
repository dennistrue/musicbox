import SwiftUI

struct ArrangementReviewCase: Identifiable {
    let id: String
    let title: String
    let subtitle: String
    let state: ArrangementSkeletonState
    let size: CGSize
    let exportFilename: String
}

enum ArrangementReviewFixtures {
    static let phone14Landscape = CGSize(width: 844, height: 390)

    static let cases: [ArrangementReviewCase] = [
        ArrangementReviewCase(
            id: "default",
            title: "Default",
            subtitle: "16 bars, 8 lanes, empty by default",
            state: ArrangementFixtures.default,
            size: phone14Landscape,
            exportFilename: "01-default"
        ),
        ArrangementReviewCase(
            id: "lane-picker",
            title: "Lane Picker",
            subtitle: "Empty lane icon opens instrument selection",
            state: ArrangementFixtures.pickerOpen,
            size: phone14Landscape,
            exportFilename: "02-lane-picker"
        ),
        ArrangementReviewCase(
            id: "assigned-lanes",
            title: "Assigned Lanes",
            subtitle: "Local lane picks update the shell in memory",
            state: ArrangementFixtures.assignedLanes,
            size: phone14Landscape,
            exportFilename: "03-assigned-lanes"
        ),
        ArrangementReviewCase(
            id: "selected-section",
            title: "Selected Section",
            subtitle: "Assigned lanes with an active grid highlight",
            state: ArrangementFixtures.selectedSection,
            size: phone14Landscape,
            exportFilename: "12-selected-section"
        ),
        ArrangementReviewCase(
            id: "expanded-master",
            title: "Expanded Master",
            subtitle: "Master controls over the arranger",
            state: ArrangementFixtures.expandedMaster,
            size: phone14Landscape,
            exportFilename: "04-expanded-master"
        ),
        ArrangementReviewCase(
            id: "expanded-tempo",
            title: "Expanded Tempo",
            subtitle: "Controls sit on top of the arranger",
            state: ArrangementFixtures.expandedTempo,
            size: phone14Landscape,
            exportFilename: "05-expanded-tempo"
        ),
        ArrangementReviewCase(
            id: "expanded-cpu",
            title: "Expanded CPU",
            subtitle: "Diagnostics menu over the arranger",
            state: ArrangementFixtures.expandedCPU,
            size: phone14Landscape,
            exportFilename: "06-expanded-cpu"
        ),
        ArrangementReviewCase(
            id: "expanded-save",
            title: "Expanded Save",
            subtitle: "Save menu over the arranger",
            state: ArrangementFixtures.expandedSave,
            size: phone14Landscape,
            exportFilename: "07-expanded-save"
        ),
        ArrangementReviewCase(
            id: "scrolled-right",
            title: "Scrolled Right",
            subtitle: "Later bars under the control overlay",
            state: ArrangementFixtures.scrolledRight,
            size: phone14Landscape,
            exportFilename: "08-scrolled-right"
        ),
        ArrangementReviewCase(
            id: "scrolled-down",
            title: "Scrolled Down",
            subtitle: "Lower lanes beyond the first four",
            state: ArrangementFixtures.scrolledDown,
            size: phone14Landscape,
            exportFilename: "09-scrolled-down"
        ),
        ArrangementReviewCase(
            id: "extended-bars",
            title: "Extended Bars",
            subtitle: "Arrangement expanded beyond 16 bars",
            state: ArrangementFixtures.extendedBars,
            size: phone14Landscape,
            exportFilename: "10-extended-bars"
        ),
        ArrangementReviewCase(
            id: "full-thirty-two-bars",
            title: "32 Bars",
            subtitle: "Fully extended arrangement with no plus bar",
            state: ArrangementFixtures.fullThirtyTwoBars,
            size: phone14Landscape,
            exportFilename: "11-full-32-bars"
        ),
        ArrangementReviewCase(
            id: "lane-controls",
            title: "Lane Controls",
            subtitle: "Assigned lane opens compact level, EQ, and FX controls",
            state: ArrangementFixtures.laneControls,
            size: phone14Landscape,
            exportFilename: "13-lane-controls"
        ),
        ArrangementReviewCase(
            id: "drum-sequencer",
            title: "Drum Sequencer",
            subtitle: "First fake-data editor screen for drum-loop editing",
            state: ArrangementFixtures.drumSequencer,
            size: phone14Landscape,
            exportFilename: "14-drum-sequencer"
        ),
        ArrangementReviewCase(
            id: "drum-kits",
            title: "Drum Kits",
            subtitle: "Settings opens a sliding kit chooser from the drum editor",
            state: ArrangementFixtures.drumSequencerKits,
            size: phone14Landscape,
            exportFilename: "15-drum-kits"
        ),
        ArrangementReviewCase(
            id: "drum-piece-picker",
            title: "Drum Piece Picker",
            subtitle: "An empty kit slot opens a sliding piece picker for add or replace",
            state: ArrangementFixtures.drumSequencerPiecePicker,
            size: phone14Landscape,
            exportFilename: "17-drum-piece-picker"
        ),
        ArrangementReviewCase(
            id: "drum-lane-controls",
            title: "Drum Lane Controls",
            subtitle: "A drum lane opens a sliding effects pane with replace and remove actions",
            state: ArrangementFixtures.drumSequencerLaneControls,
            size: phone14Landscape,
            exportFilename: "16-drum-lane-controls"
        )
    ]
}
