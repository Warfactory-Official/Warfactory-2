// RBMK irradiation channel. One item in; one item and/or one fluid out. flux = neutrons one run takes (default 10000).
ServerEvents.recipes(event => {
    const irradiate = (id, input, output, flux) => event.recipes.wfcore.rbmk_irradiation(`wf2:${id}`)
        .itemInputs(input).itemOutputs(output).addData('flux', flux).duration(1).hideDuration(true)

    irradiate('uranium_233', '3x gtceu:thorium_dust', 'wfcore:zirnox_u233', 20000)
    irradiate('plutonium_239', 'gtceu:uranium_238_dust', 'gtceu:plutonium_239_dust', 40000)
})
