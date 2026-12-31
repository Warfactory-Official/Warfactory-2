// 16 blocks x 2500 = 40k ore. No scatter: placed by WFDeposits.node / region only.
StartupEvents.registry('item', event => {
    event.create('wf2:rich_uraninite').texture('wf2:item/rich_uraninite')
})

WFDeposits.add('wf2:rich_uraninite_deposit')
    .name('wf2.deposit.rich_uraninite')
    .texture('minecraft:block/stone')
    .overlay('gtceu:block/material_sets/dull/ore')
    .overlayColor(0xB6F03C)
    .prospectorMaterial('uraninite')
    .dimension('minecraft:overworld')
    .clusterSize(4, 4).yield(2500, 2500)
    .stock(false)
    .register()
