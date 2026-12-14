/* Dashboard palette for SVG charts, where CSS variables are not always resolved (gradients, filters). */
export const CRIMSON = "#910000"
export const CRIMSON_DEEP = "#5e0000"
export const CRIMSON_BRIGHT = "#c41414"
export const STEEL = "#828282"
export const STEEL_DEEP = "#5c5c5c"
export const INK = "#1c1c1e"
export const GRID = "#ebebeb"
export const AXIS_TEXT = "#6b6b6b"

export const TOOLTIP_STYLE = {
  background: INK,
  border: "none",
  borderRadius: 0,
  color: "#fff",
  fontSize: 12,
  padding: "8px 10px",
  boxShadow: "0 12px 28px -10px rgb(0 0 0 / .45)",
} as const
