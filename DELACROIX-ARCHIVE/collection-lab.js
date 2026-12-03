import { labCopy } from "./collection-lab-copy.js";

const guidePaths = {
  "liberty-leading-people": [[[0.12, 0.81], [0.51, 0.055], [0.91, 0.81], [0.12, 0.81]]],
  "barque-dante": [
    [[0.04, 0.70], [0.27, 0.72], [0.57, 0.75], [0.89, 0.66]],
    [[0.27, 0.71], [0.38, 0.44], [0.285, 0.18]],
  ],
  "massacre-chios": [
    [[0, 0.34], [0.99, 0.35]],
    [[0.05, 0.83], [0.43, 0.87], [0.86, 0.81]],
  ],
  "death-sardanapalus": [[[0.18, 0.19], [0.39, 0.35], [0.64, 0.58], [0.70, 0.79]]],
  "lion-hunt-chicago": [[[0.17, 0.72], [0.57, 0.26], [0.79, 0.72]]],
  "greek-cavalry-resting": [[[0.35, 0.76], [0.40, 0.72], [0.52, 0.85], [0.67, 0.80]]],
  "sea-at-dieppe": [
    [[0.02, 0.39], [0.88, 0.39]],
    [[0.04, 0.69], [0.84, 0.65]],
  ],
  "two-boats-at-dieppe": [
    [[0.16, 0.12], [0.19, 0.55]],
    [[0.62, 0.09], [0.64, 0.65]],
    [[0.04, 0.49], [0.34, 0.59]],
    [[0.43, 0.68], [0.89, 0.77]],
  ],
  "bodies-for-liberty": [[[0.22, 0.33], [0.47, 0.47], [0.63, 0.72]]],
  "royal-tiger-cleveland": [
    [[0.06, 0.65], [0.29, 0.47], [0.61, 0.50], [0.93, 0.71]],
    [[0.02, 0.31], [0.51, 0.34], [0.99, 0.27]],
  ],
};

export const collectionUi = labCopy.ui;
export const labExperiments = Object.fromEntries(
  Object.entries(guidePaths).map(([id, paths]) => [id, { ...labCopy.exercises[id], paths }]),
);

export const labPairs = [
  { ids: ["liberty-leading-people", "bodies-for-liberty"] },
  { ids: ["sea-at-dieppe", "two-boats-at-dieppe"] },
  { ids: ["lion-hunt-chicago", "royal-tiger-cleveland"] },
  { ids: ["greek-cavalry-resting", "massacre-chios"] },
];

export function workKind(work) {
  return work.kind || (work.id === "saada-preciada" ? "drawing" : "painting");
}
