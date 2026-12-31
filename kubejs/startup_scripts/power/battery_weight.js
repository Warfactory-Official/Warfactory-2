// kg. Combat-relevant => weighted. Hulls 0.
const BATTERY_KG = {
    'wfcore:lv_lead_acid_battery': 8,
    'wfcore:mv_lead_acid_battery': 20,
    'wfcore:lv_single_use_battery': 1,
    'wfcore:mv_single_use_battery': 2,
    'gtceu:ev_vanadium_battery': 6,
    'gtceu:iv_vanadium_battery': 8,
    'gtceu:luv_vanadium_battery': 10,
    'gtceu:zpm_naquadria_battery': 12,
    'gtceu:uv_naquadria_battery': 15,
    'gtceu:max_battery': 20,
    'gtceu:energy_crystal': 5,
    'gtceu:lapotron_crystal': 8,
    'gtceu:lapotronic_energy_orb': 15,
    'gtceu:lapotronic_energy_orb_cluster': 20,
    'gtceu:energy_module': 25,
    'gtceu:energy_cluster': 30,
    'gtceu:zero_point_module': 30,
}
;[['lv', 1], ['mv', 2], ['hv', 4]].forEach(([tier, kg]) => ['sodium', 'cadmium', 'lithium']
    .forEach(cell => { BATTERY_KG[`gtceu:${tier}_${cell}_battery`] = kg }))

if (Platform.isLoaded('wfweight')) {
    Object.keys(BATTERY_KG).forEach(id => WeightConfig.setItemWeight(id, BATTERY_KG[id]))
}
