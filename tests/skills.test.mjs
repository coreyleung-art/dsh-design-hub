/**
 * Global design skill suite tests. Run: node tests/skills.test.mjs
 */
import assert from 'node:assert/strict'
import {
  A11Y_SKILL_NAME,
  DESIGN_PROMPT_SECTION,
  DESIGN_SKILLS,
  MOBILE_SKILL_NAME,
  DSH_SKILL_NAME,
  REVIEW_SKILL_NAME,
  SKILL_NAME,
  TOKENS_SKILL_NAME,
  WORKBENCH_SKILL_NAME,
  registerDesignPrompt,
  registerDesignSkills,
} from '../lib/skill.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const names = DESIGN_SKILLS.map((skill) => skill.name)
check('skill count', DESIGN_SKILLS.length === 13)
check('skill names unique', new Set(names).size === 13)
check('cli included', names.includes('design-hub-cli'))
check('master included', names.includes(SKILL_NAME))
check('review included', names.includes(REVIEW_SKILL_NAME))
check('tokens included', names.includes(TOKENS_SKILL_NAME))
check('a11y included', names.includes(A11Y_SKILL_NAME))
check('workbench included', names.includes(WORKBENCH_SKILL_NAME))
check('cli included', names.includes('design-hub-cli'))
check('mobile included', names.includes(MOBILE_SKILL_NAME))
check('dsh plugin design included', names.includes(DSH_SKILL_NAME) && DSH_SKILL_NAME === 'design-dsh-plugin')
for (const skill of DESIGN_SKILLS) {
  check(skill.name + ' description', typeof skill.description === 'string' && skill.description.length > 20)
  check(skill.name + ' whenToUse', typeof skill.whenToUse === 'string' && skill.whenToUse.length > 20)
  check(skill.name + ' content', typeof skill.content === 'string' && skill.content.includes('# '))
}
check('master routes review', DESIGN_SKILLS[0].content.includes('design-review'))
check('review uses validate', DESIGN_SKILLS[1].content.includes('design_validate'))
check('tokens uses export', DESIGN_SKILLS[2].content.includes('design_export'))
check('a11y uses validate', DESIGN_SKILLS[3].content.includes('design_validate'))
check('workbench uses artifact', DESIGN_SKILLS[4].content.includes('design_artifact'))
check('graphic uses print', DESIGN_SKILLS[5].content.includes('design_graphic') && DESIGN_SKILLS[5].content.includes('print'))
check('3d uses inspect', DESIGN_SKILLS[6].content.includes('design_3d') && DESIGN_SKILLS[6].content.includes('inspect'))
check('video uses inspect', DESIGN_SKILLS[7].content.includes('design_video') && DESIGN_SKILLS[7].content.includes('inspect'))
check('mobile uses design_mobile', DESIGN_SKILLS.find((skill) => skill.name === MOBILE_SKILL_NAME).content.includes('design_mobile') && DESIGN_SKILLS.find((skill) => skill.name === MOBILE_SKILL_NAME).content.includes('HarmonyOS'))
check('master routes mobile', DESIGN_SKILLS[0].content.includes('design-mobile'))
const dshSkill = DESIGN_SKILLS.find((skill) => skill.name === DSH_SKILL_NAME)
check('dsh skill content', dshSkill.content.includes('design_dsh') && dshSkill.content.includes('--dsw-alias-brand-primary') && dshSkill.content.includes('--dsw-alias-state-business-primary') && dshSkill.content.includes('design-dsh-plugin'))
check('master routes dsh plugin', DESIGN_SKILLS[0].content.includes('design-dsh-plugin') && DESIGN_SKILLS[0].content.includes('design_dsh'))

check('prompt name', DESIGN_PROMPT_SECTION.name === 'design-hub-capability')
check('prompt order', Number.isFinite(DESIGN_PROMPT_SECTION.order))
check('prompt mentions skills', DESIGN_PROMPT_SECTION.text.includes('design-master') && DESIGN_PROMPT_SECTION.text.includes('design-review'))
check('prompt mentions workbench', DESIGN_PROMPT_SECTION.text.includes('design-workbench'))
check('prompt mentions dsh plugin', DESIGN_PROMPT_SECTION.text.includes('design-dsh-plugin') && DESIGN_PROMPT_SECTION.text.includes('design_dsh'))

const effects = []
const registered = []
const unregistered = []
const prompted = []
const ctx = {
  get(key) {
    if (key === 'skills') {
      return {
        register(skill) {
          registered.push(skill)
          return () => { unregistered.push(skill.name) }
        },
      }
    }
    if (key === 'systemPrompt') {
      return {
        section(section) {
          prompted.push(section)
          return () => {}
        },
      }
    }
    return undefined
  },
  effect(fn, label) {
    const dispose = fn()
    effects.push({ label, dispose })
    return dispose
  },
}
const warnings = []
const ok = registerDesignSkills(ctx, (_ctx, message, error) => warnings.push(message + ':' + error))
check('register skills ok', ok === true)
check('registered thirteen', registered.length === 13)
check('registered cli', registered.some((skill) => skill.name === 'design-hub-cli'))
check('registered runtime', registered.every((skill) => skill.source === 'runtime'))
check('registered review', registered.some((skill) => skill.name === REVIEW_SKILL_NAME))
check('registered workbench', registered.some((skill) => skill.name === WORKBENCH_SKILL_NAME))
check('registered dsh plugin', registered.some((skill) => skill.name === DSH_SKILL_NAME))
check('no warnings', warnings.length === 0)
check('prompt ok', registerDesignPrompt(ctx, (_ctx, message) => warnings.push(message)) === true)
check('prompt registered', prompted.length === 1 && prompted[0].name === DESIGN_PROMPT_SECTION.name)

for (const effect of effects) effect.dispose()
check('disposed skills', unregistered.length === 13)

const missing = registerDesignSkills({ get: () => undefined, effect() {} }, () => {})
check('missing skills service', missing === false)
const missingPrompt = registerDesignPrompt({ get: () => undefined, effect() {} }, () => {})
check('missing prompt service', missingPrompt === false)

console.log('design-hub skills: ' + String(checks) + ' checks passed')
