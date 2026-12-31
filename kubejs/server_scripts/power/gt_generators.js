// Replaced by wfcore turbines, engines, boilers on heating beds. Large plasma turbine stays. Primitive blast furnace -> Large Blast Furnace.
ServerEvents.recipes(event => {
    const gone = ['steam_large_turbine', 'gas_large_turbine', 'large_combustion_engine', 'extreme_combustion_engine', 'primitive_blast_furnace']
    ;['combustion', 'steam_turbine', 'gas_turbine'].forEach(g => ['lv', 'mv', 'hv'].forEach(t => gone.push(`${t}_${g}`)))
    ;['bronze', 'steel', 'titanium', 'tungstensteel'].forEach(m => gone.push(`${m}_large_boiler`))
    ;['solid', 'liquid', 'solar'].forEach(b => ['lp', 'hp'].forEach(p => gone.push(`${p}_steam_${b}_boiler`)))
    gone.forEach(id => {
        let hits = 0
        event.forEachRecipe({ output: `gtceu:${id}` }, () => hits++)
        if (hits === 0) throw new Error(`gtceu:${id}: no recipe to remove`)
        event.remove({ output: `gtceu:${id}` })
    })
})
