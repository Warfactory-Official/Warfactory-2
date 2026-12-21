// Gun alloy recipe gates. Research defined in startup_scripts/research/gunsmithing.js.
// EBF + vacuum freezer consume gated dust/hot ingots => left open.
const GUN_ALLOYS = ['bimetal', 'chrome_silicon_steel', 'chromoly', 'aluminium_7075', 'glass_filled_nylon',
    'cmv_steel', 'carpenter_158', 'stainless_416r', 'ti_6al_4v', 'inconel_718', 'tungsten_heavy_alloy', 'staballoy']

ServerEvents.recipes(event => {
    GUN_ALLOYS.forEach(m => {
        let filter = m === 'bimetal' ? [{ id: 'wfcore:forming_press/bimetal_plate' }] : [
            { id: `wfcore:mixer/${m}_dust` },
            { id: new RegExp(`^gtceu:alloy_blast_smelter/${m}(_gas)?$`) },
        ]
        let hits = 0
        event.forEachRecipe(filter, r => {
            r.addCondition(WFResearch.condition(`alloy_${m}`))
            hits++
        })
        if (hits === 0) throw new Error(`gun alloy gate ${m}: no recipes`)
    })
})
