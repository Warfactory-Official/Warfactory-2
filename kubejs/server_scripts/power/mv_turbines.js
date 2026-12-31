// Big steam turbine at MV: GregTech asks HV for its rotors (400 EU/t) and casings (Blue Steel).
const MV_ROTORS = ['iron', 'bronze', 'brass', 'wrought_iron', 'invar', 'steel']
const $Rotor = Java.loadClass('com.gregtechceu.gtceu.common.item.behavior.TurbineRotorBehaviour')

ServerEvents.recipes(event => {
    const { assembler } = event.recipes.gtceu
    MV_ROTORS.forEach(m => {
        const old = `gtceu:assembler/assemble_${m}_turbine_blade`
        let hits = 0
        event.forEachRecipe({ id: old }, () => hits++)
        if (hits === 0) throw new Error(`${old}: no recipe to replace`)
        event.remove({ id: old })
        const rotor = Item.of('gtceu:turbine_rotor')
        $Rotor.getBehaviour(rotor).setPartMaterial(rotor, `gtceu:${m}`)
        assembler(`wf2:${m}_turbine_rotor`).itemInputs(`8x gtceu:${m}_turbine_blade`, 'gtceu:long_magnalium_rod')
            .itemOutputs(rotor).duration(400).EUt(120)
    })
    assembler('wf2:steel_turbine_casing').itemInputs('6x gtceu:magnalium_plate', 'gtceu:steel_frame')
        .itemOutputs('4x gtceu:steel_turbine_casing').circuit(7).duration(100).EUt(120)
})
