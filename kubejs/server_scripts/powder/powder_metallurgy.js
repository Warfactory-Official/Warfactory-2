// Powder -> compact (forming_press or stamping_press, same die) -> EBF: parts, or a slumped batch -> macerator -> powder.
// All numbers proposals.
// only: melt route removed. binder: per dust pressed. ticks: sintering per dust, default 400. blend: pressed instead of its own dust.
const POWDERS = {
    'gtceu:bronze': { temp: 1100, eut: 120, press: 30 },
    'gtceu:steel': { temp: 1400, eut: 120, press: 120, blend: ['gtceu:iron_dust', 'gtceu:small_carbon_dust'] },
    'gtceu:neodymium': { temp: 1300, eut: 480, press: 480, ticks: 1200, only: true, binder: 'gtceu:small_iron_dust' },
    'gtceu:samarium': { temp: 1500, eut: 7680, press: 1920, ticks: 600, only: true, binder: 'gtceu:small_cobalt_dust' },
    'wfcore:tungsten_heavy_alloy': { temp: 1750, eut: 7680, press: 1920, ticks: 800, only: true },
    'gtceu:tungsten_carbide': { temp: 1700, eut: 1920, press: 480, ticks: 800, only: true, binder: 'gtceu:small_cobalt_dust' },
    'wfcore:boron_carbide': { temp: 2400, eut: 1920, press: 480, ticks: 800 },
    'gtceu:tantalum_carbide': { temp: 2200, eut: 1920, press: 480, ticks: 800, only: true, binder: 'gtceu:small_cobalt_dust' },
}
// [circuit, gas, mB per dust, success of 10000, research]
const SINTER_GAS = [
    [1, null, 0, 7000],
    [2, 'gtceu:nitrogen', 250, 8500],
    [3, 'gtceu:hydrogen', 250, 9500, 'powder_hydrogen'],
]
const RECOVERED = 9000

ServerEvents.recipes(event => {
    const wf = event.recipes.wfcore, gt = event.recipes.gtceu

    wf.basic_mill('wf2:blank_die').itemInputs('4x gtceu:steel_ingot').itemOutputs('wfcore:stamping_die').duration(400).EUt(30)
    let circuit = 1
    WFPress.shapes().forEach(shape => {
        wf.basic_mill(`wf2:die_${shape.split(':')[1]}`).itemInputs('wfcore:stamping_die').circuit(circuit++)
            .itemOutputs(WFPress.die(shape)).duration(600).EUt(30)
    })

    Object.keys(POWDERS).forEach(material => {
        const powder = POWDERS[material], name = material.split(':')[1]
        WFPress.pressings(material).forEach(p => {
            const id = `wf2:${name}_${p.shape()}`, dust = p.dust().count
            const mixes = [['', [p.dust()].concat(powder.binder ? [`${dust}x ${powder.binder}`] : [])]]
            if (powder.blend) mixes.push(['_blend', powder.blend.map(i => `${dust}x ${i}`)])
            mixes.forEach(([suffix, inputs]) => {
                ;[[gt.forming_press, 200], [wf.stamping_press, 100]].forEach(([machine, ticks]) => {
                    machine(id + suffix).notConsumableItem(p.die()).itemInputs(inputs).itemOutputs(p.compact()).duration(ticks * dust).EUt(powder.press)
                })
            })
            SINTER_GAS.forEach(([circuit, gas, mb, good, research]) => {
                const r = gt.electric_blast_furnace(`${id}_sinter_${circuit}`).itemInputs(p.compact()).circuit(circuit)
                    .chancedOutput(p.part(), good).chancedOutput(p.slumped(), 10000 - good).chancedItemOutputLogic('gtceu:xor')
                    .blastFurnaceTemp(powder.temp).duration((powder.ticks || 400) * dust).EUt(powder.eut)
                if (gas) r.inputFluids(Fluid.of(gas, mb * dust))
                if (research) r.addCondition(WFResearch.condition(research))
            })
        })
        gt.macerator(`wf2:slumped_${name}`).itemInputs(`${material.split(':')[0]}:slumped_${name}`)
            .chancedOutput(`${material}_dust`, RECOVERED).duration(200).EUt(30)

        if (powder.only) {
            // Magnetic dust melts too.
            let hits = 0
            let melt = { id: new RegExp(`^gtceu:(electric_blast_furnace/blast|alloy_blast_smelter)[_/](magnetic_)?${name}(_gas)?$`) }
            event.forEachRecipe(melt, () => hits++)
            if (hits === 0) throw new Error(`${material}: no melt route to remove`)
            event.remove(melt)
        }
    })
})
