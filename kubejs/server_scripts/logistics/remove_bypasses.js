// Ways to move weapons around the logistics systems.
ServerEvents.recipes(event => {
    const gone = [
        'ae2:quantum_ring', 'ae2:quantum_link',
        'ae2:spatial_io_port', 'ae2:spatial_pylon', 'ae2:spatial_anchor',
        'minecraft:ender_chest'
    ]
    ;['2', '16', '128'].forEach(s => gone.push(`ae2:spatial_cell_component_${s}`, `ae2:spatial_storage_cell_${s}`))
    ;['item', 'fluid'].forEach(kind => ['1k', '4k', '16k', '64k', '256k']
        .forEach(size => gone.push(`ae2:portable_${kind}_cell_${size}`)))
    gone.forEach(id => {
        let hits = 0
        event.forEachRecipe({ output: id }, () => hits++)
        if (hits === 0) throw new Error(`${id}: no recipe to remove`)
        event.remove({ output: id })
    })
})
