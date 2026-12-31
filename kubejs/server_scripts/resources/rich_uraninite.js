ServerEvents.recipes(event => {
    event.recipes.wfcore.drilling('wf2:drill_rich_uraninite').itemOutputs('wf2:rich_uraninite')
        .addCondition(WFDeposits.condition('wf2:rich_uraninite_deposit')).duration(200).EUt(120)
    event.recipes.gtceu.centrifuge('wf2:rich_uraninite').itemInputs('wf2:rich_uraninite')
        .itemOutputs('gtceu:uranium_238_dust').duration(400).EUt(120)
})
