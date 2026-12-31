// Ungated: usable before a research unit exists. Single-use cells never an input: a spent cell would craft into a full one.
ServerEvents.recipes(event => {
    event.shaped('wfcore:lv_single_use_battery', [' W ', 'PRP', ' C '], {
        W: 'gtceu:copper_single_wire', P: 'gtceu:iron_plate', R: 'minecraft:redstone', C: 'gtceu:coal_dust',
    }).id('wf2:lv_single_use_battery')
    event.recipes.gtceu.assembler('wf2:lv_single_use_battery').circuit(9)
        .itemInputs('2x gtceu:iron_plate', 'gtceu:copper_single_wire', 'minecraft:redstone', 'gtceu:coal_dust')
        .itemOutputs('wfcore:lv_single_use_battery').duration(100).EUt(7)
    event.recipes.gtceu.assembler('wf2:mv_single_use_battery').circuit(9)
        .itemInputs('2x gtceu:steel_plate', 'gtceu:copper_single_cable', '2x minecraft:redstone', '4x gtceu:coal_dust')
        .itemOutputs('wfcore:mv_single_use_battery').duration(200).EUt(30)

    event.recipes.gtceu.assembler('wf2:lv_lead_acid_battery')
        .itemInputs('3x gtceu:lead_plate', 'gtceu:tin_single_cable')
        .inputFluids(Fluid.of('gtceu:sulfuric_acid', 500))
        .itemOutputs('wfcore:lv_lead_acid_battery').duration(200).EUt(16)
    event.recipes.gtceu.assembler('wf2:mv_lead_acid_battery')
        .itemInputs('8x gtceu:lead_plate', '2x gtceu:copper_single_cable')
        .inputFluids(Fluid.of('gtceu:sulfuric_acid', 2000))
        .itemOutputs('wfcore:mv_lead_acid_battery').duration(300).EUt(60)

    // 2x stock lithium.
    ;[['lv', 4, 100], ['mv', 16, 400], ['hv', 32, 1600]].forEach(([tier, dust, ticks]) => {
        const old = `gtceu:canner/lithium_battery_${tier}`
        let hits = 0
        event.forEachRecipe({ id: old }, () => hits++)
        if (hits !== 1) throw new Error(`${old}: missing`)
        event.remove({ id: old })
        event.recipes.gtceu.canner(`wf2:${tier}_lithium_battery`)
            .itemInputs(`gtceu:${tier}_battery_hull`, `${dust}x gtceu:lithium_dust`)
            .itemOutputs(`gtceu:${tier}_lithium_battery`)
            .addCondition(WFResearch.condition(`battery_${tier}_lithium`)).duration(ticks).EUt(2)
    })
})
