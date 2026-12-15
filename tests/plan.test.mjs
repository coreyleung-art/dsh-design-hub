/**
 * design_plan tests. Run: node tests/plan.test.mjs
 */
import assert from 'node:assert/strict'
import { buildPlan, inferDirection, inferMobilePlatform, inferPlatform, renderPlan } from '../lib/plan.js'
import { RECIPES, findRecipe, inferRecipe, listRecipes } from '../lib/recipes.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

check('recipe count', RECIPES.length === 8)
check('recipe list', listRecipes().length === 8)
check('find recipe', findRecipe('dashboard').name === '后台仪表盘')
check('infer dashboard', inferRecipe('给一个 B2B 数据分析后台做仪表盘') === 'dashboard')
check('infer checkout', inferRecipe('移动端咖啡店结算页') === 'mobile-checkout')
check('infer auth', inferRecipe('B2B 登录页') === 'auth')
check('infer pricing', inferRecipe('产品定价页') === 'pricing')
check('infer platform mobile', inferPlatform('移动端结算页') === 'mobile')
check('infer platform web', inferPlatform('后台仪表盘') === 'web')
check('infer mobile ios', inferMobilePlatform('做一个 iOS 记账 App') === 'ios')
check('infer mobile android', inferMobilePlatform('Jetpack Compose 安卓应用') === 'android')
check('infer mobile harmony', inferMobilePlatform('纯血鸿蒙 ArkUI 应用') === 'harmonyos')
check('direction dark', inferDirection('暗色后台', true).keywords.includes('暗色'))

const cases = [
  {
    brief: '给一个 B2B 数据分析后台做仪表盘，React，需要暗色模式，数据密集',
    recipe: 'dashboard',
    systems: ['antd', 'mui', 'carbon'],
  },
  {
    brief: '做一个面向开发者的 AI 产品落地页，营销首屏，React + Tailwind，极简风格',
    recipe: 'marketing-hero',
    systems: ['shadcn', 'tailwind'],
  },
  {
    brief: 'Vue 3 中后台的账号设置表单，含头像、密码、通知',
    recipe: 'settings-form',
    systems: ['element-plus', 'arco'],
  },
  {
    brief: '移动端咖啡店结算页，Vue，品牌色 #14532d',
    recipe: 'mobile-checkout',
    systems: ['vant'],
    platform: 'mobile',
  },
  {
    brief: 'SaaS 客户列表数据表格，含筛选、批量操作、空状态，React',
    recipe: 'data-table',
    systems: ['antd', 'mui', 'mantine'],
  },
  {
    brief: 'B2B 登录页，邮箱 + 企业 SSO，Vue',
    recipe: 'auth',
    systems: ['element-plus', 'arco'],
  },
]

for (const item of cases) {
  const plan = buildPlan({ brief: item.brief })
  check(item.recipe + ' ok', plan.ok === true)
  check(item.recipe + ' recipe', plan.recipe.id === item.recipe)
  check(item.recipe + ' system', item.systems.includes(plan.decision.system.id))
  check(item.recipe + ' sections', plan.pageSpec.sections.length >= 3)
  check(item.recipe + ' components', plan.pageSpec.components.length >= 3)
  check(item.recipe + ' states', plan.pageSpec.states.length >= 3)
  check(item.recipe + ' a11y', plan.pageSpec.a11y.length >= 4)
  check(item.recipe + ' responsive', plan.pageSpec.responsive.length >= 2)
  check(item.recipe + ' rejected', plan.decision.system.rejected.length >= 1)
  check(item.recipe + ' next bridge', plan.next.some((step) => step.tool === 'design_bridge'))
  check(item.recipe + ' json safe', Number.isFinite(JSON.stringify(plan).length))
  if (item.platform !== undefined) check(item.recipe + ' platform', plan.platform === item.platform)
  const rendered = renderPlan(plan)
  check(item.recipe + ' render', rendered.includes('# Design plan') && rendered.includes('## 页面结构'))
}

const forced = buildPlan({ brief: '做一个 React 后台', systemId: 'element-plus' })
check('forced system', forced.ok === true && forced.decision.system.id === 'element-plus')

const missingSystem = buildPlan({ brief: '做一个后台', systemId: 'not-a-system' })
check('missing system fails', missingSystem.ok === false)

const empty = buildPlan({})
check('empty brief fails', empty.ok === false)

const mobile = buildPlan({ brief: '移动端结算页，Vue', brand: '#14532d' })
check('mobile overrides text', mobile.decision.tokens.overrides.some((entry) => entry.slot === 'text.md' && entry.value === '16px'))
check('brand override', mobile.decision.tokens.overrides.some((entry) => entry.slot === 'color.brand' && entry.value === '#14532d'))
check('mobile layout', mobile.pageSpec.layout.maxWidth === '100%')

const briefBrand = buildPlan({ brief: '移动端结算页，品牌色 #14532d' })
check('brief brand parsed', briefBrand.decision.tokens.overrides.some((entry) => entry.slot === 'color.brand' && entry.value === '#14532d'))
check('brief brand removes risk', !briefBrand.decision.risks.some((risk) => risk.includes('品牌色')))

const compact = buildPlan({ brief: '数据密集后台', density: 'compact' })
check('compact override', compact.decision.tokens.overrides.some((entry) => entry.slot === 'space.md' && entry.value === '8px'))

const iosPlan = buildPlan({ brief: '做一个记账应用首页，需要 SwiftUI', platformId: 'ios', framework: 'swiftui' })
check('ios native plan ok', iosPlan.ok === true && iosPlan.platform === 'mobile' && iosPlan.mobilePlatform === 'ios')
check('ios native system selected', iosPlan.decision.system.id === 'ios')
check('ios native mobile decision', iosPlan.decision.mobile.platformId === 'ios' && iosPlan.decision.mobile.coreConfidence === 'partial')
check('ios native next mobile', iosPlan.next.some((step) => step.tool === 'design_mobile' && step.args.platformId === 'ios'))
check('ios touch target rule', iosPlan.pageSpec.a11y.some((item) => item.includes('44×44 pt')))
check('ios plan render mobile', renderPlan(iosPlan).includes('移动规范包') && renderPlan(iosPlan).includes('（ios）'))

const androidPlan = buildPlan({ brief: '安卓应用登录与首页', platformId: 'android', framework: 'jetpack-compose' })
check('android native system selected', androidPlan.ok === true && androidPlan.decision.system.id === 'material3' && androidPlan.mobilePlatform === 'android')
check('android touch target rule', androidPlan.pageSpec.a11y.some((item) => item.includes('48×48 dp')))

const harmonyPlan = buildPlan({ brief: '鸿蒙应用的设置页，ArkUI', platformId: 'harmonyos', framework: 'arkui' })
check('harmony native system selected', harmonyPlan.ok === true && harmonyPlan.decision.system.id === 'harmonyos' && harmonyPlan.mobilePlatform === 'harmonyos')
check('harmony touch target rule', harmonyPlan.pageSpec.a11y.some((item) => item.includes('48×48 vp')))
check('harmony plan mobile template', harmonyPlan.next.some((step) => step.tool === 'design_mobile' && step.args.action === 'template'))

const inferredIos = buildPlan({ brief: '做一个 iOS 咖啡店结算 App，SwiftUI' })
check('inferred ios platform', inferredIos.ok === true && inferredIos.mobilePlatform === 'ios' && inferredIos.decision.system.id === 'ios')
const badPlatform = buildPlan({ brief: '做一个应用首页', platformId: 'windows-phone' })
check('unknown mobile platform fails', badPlatform.ok === false && Array.isArray(badPlatform.available))

console.log('design-hub plan: ' + String(checks) + ' checks passed')
