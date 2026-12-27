export const links = [
  ["features", "Features"],
  ["models", "AI personas"],
  ["how-it-works", "How it works"],
  ["architect", "Developer"],
];

export function linkTo(id) {
  return id === "architect" ? "/creator" : "/#" + id;
}
