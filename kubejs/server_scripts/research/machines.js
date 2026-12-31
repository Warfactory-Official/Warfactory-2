// First research machine + MV rack: nothing here gated, all research needs CWU. HV+ cards open.
// All numbers proposals. 4 processors, 1 memory, 1 fan = 64 CWU/t.
ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu
    const build = (id, count, inputs, ticks) =>
        gt.assembler(`wf2:${id}`).itemInputs(inputs).itemOutputs(`${count}x wfcore:${id}`).duration(ticks).EUt(120)

    // Zinc = its own decomposition, no gain.
    gt.chemical_bath('wf2:galvanized_steel').itemInputs('gtceu:steel_ingot').inputFluids(Fluid.of('gtceu:zinc', 144))
        .itemOutputs('2x wfcore:galvanized_steel_ingot').duration(200).EUt(30)

    build('server_rack_casing', 2, ['gtceu:aluminium_frame', '4x gtceu:aluminium_plate'], 100)
    build('server_rack', 1, ['wfcore:server_rack_casing', '4x #gtceu:circuits/mv', '2x gtceu:mv_electric_motor', 'gtceu:computer_monitor_cover'], 400)
    build('rack_cpu_mv', 1, ['2x #gtceu:circuits/mv', '4x gtceu:fine_gold_wire', 'gtceu:aluminium_plate'], 200)
    build('rack_ram_mv', 1, ['#gtceu:circuits/mv', '4x gtceu:ram_chip', 'gtceu:aluminium_plate'], 200)
    build('rack_fan_mv', 1, ['2x gtceu:mv_electric_motor', '2x gtceu:steel_rotor', 'gtceu:aluminium_plate'], 200)

    build('copper_network_cable', 4, ['2x gtceu:copper_single_cable', '4x gtceu:copper_foil'], 100)
    build('mv_computation_transmission_hatch', 1, ['gtceu:mv_machine_hull', '2x #gtceu:circuits/mv', '4x wfcore:copper_network_cable'], 200).circuit(1)
    build('mv_computation_reception_hatch', 1, ['gtceu:mv_machine_hull', '2x #gtceu:circuits/mv', '4x wfcore:copper_network_cable'], 200).circuit(2)

    build('research_unit', 1, ['gtceu:solid_machine_casing', '4x #gtceu:circuits/mv', '2x gtceu:mv_electric_motor', 'gtceu:computer_monitor_cover', '4x gtceu:fine_gold_wire'], 400)
})
