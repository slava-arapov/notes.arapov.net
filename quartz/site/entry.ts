import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { Navigation } from "./garden/navigation"
import { AnalyticsFallback, GardenPages, PageHistory } from "./garden/site"

const config = await loadQuartzConfig()
const { defaults } = await loadQuartzLayout()
export const layout = await loadQuartzLayout({
  defaults: {
    left: [...(defaults.left ?? []), Navigation],
    afterBody: [...(defaults.afterBody ?? []), PageHistory],
    footer: [...(defaults.footer ?? []), AnalyticsFallback],
  },
})
config.plugins.emitters.push(GardenPages)

export default config
