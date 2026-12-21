// `/wftest vehicles`: per vehicle-factory recipe, build the multiblock from its GT pattern in the sky,
// feed the recipe's inputs, keep the energy hatch full, pass when the output vehicle stands near the bed.
// `/wftest energy`: humvee parked on a steel drum of GT diesel; Mavic (electric via startup override) on an HV
// energy output hatch facing up.
// Results -> logs/kubejs/server.log `[WFTest]`.
const $MetaMachine = Java.loadClass('com.gregtechceu.gtceu.api.machine.MetaMachine')
const $StructureHelper = Java.loadClass('com.gregtechceu.gtceu.api.multiblock.util.AbstractStructureHelper')
const $RecipeHelper = Java.loadClass('com.gregtechceu.gtceu.api.recipe.RecipeHelper')
const $Int2IntArrayMap = Java.loadClass('it.unimi.dsi.fastutil.ints.Int2IntArrayMap')
const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const $AABB = Java.loadClass('net.minecraft.world.phys.AABB')
const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $FluidAction = Java.loadClass('net.neoforged.neoforge.fluids.capability.IFluidHandler$FluidAction')
const $VehicleFactoryRecipes = Java.loadClass('com.norwood.wfcore.common.data.VehicleFactoryRecipes')
const $PackagedVehicleItem = Java.loadClass('com.norwood.wfcore.common.item.PackagedVehicleItem')
const $AbstractVehicle = Java.loadClass('com.wf.combinedassault.vehicle.entity.AbstractVehicle')
const $VehicleCatalogue = Java.loadClass('com.wf.combinedassault.vehicle.api.VehicleCatalogue')
const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
const $Direction = Java.loadClass('net.minecraft.core.Direction')
const $Capabilities = Java.loadClass('net.neoforged.neoforge.capabilities.Capabilities')
const $FluidStack = Java.loadClass('net.neoforged.neoforge.fluids.FluidStack')
const $GTCapability = Java.loadClass('com.gregtechceu.gtceu.api.capability.GTCapability')
const $GregTechCompat = Java.loadClass('com.wf.combinedassault.energy.GregTechCompat')

const WFTEST_FACTORIES = ['light_ground_vehicle_factory', 'tank_assembly', 'light_plane_assembler',
    'heavy_plane_assembler', 'heavy_vehicle_depot', 'helicopter_assembler', 'naval_vehicle_deployer']
// Ability candidate id suffix -> part placed (1 each). Min-count abilities not listed => GT's first candidate.
const WFTEST_PARTS = [
    ['energy_input_hatch', 'gtceu:iv_energy_input_hatch'],
    ['input_bus', 'gtceu:hv_input_bus'],
    ['input_hatch', 'gtceu:hv_input_hatch'],
]
const WFTEST_Y = 200
const WFTEST_Z = 4000
const WFTEST_SPACING = 96
const WFTEST_GRACE = 600

let wftestCases = []

function wftestLog(server, msg) {
    console.info(`[WFTest] ${msg}`)
    server.tell(`[WFTest] ${msg}`)
}

function wftestBlockId(state) {
    return String($BuiltInRegistries.BLOCK.getKey(state.getBlock()))
}

function wftestPartFor(base) {
    let it = base.getCandidates().iterator()
    while (it.hasNext()) {
        let id = wftestBlockId(it.next().getBlockState())
        for (let i = 0; i < WFTEST_PARTS.length; i++) {
            let p = WFTEST_PARTS[i]
            if (id.endsWith(p[0]) && !(p[0] == 'input_hatch' && id.endsWith('energy_input_hatch'))) return p[1]
        }
    }
    return null
}

// One WFTEST_PARTS entry per structure, first slot that accepts it; else first candidate of first predicate.
function wftestPick(multi, used) {
    let bases = []
    let walk = m => { m.predicates().forEach(b => bases.push(b)); m.children().forEach(walk) }
    walk(multi)
    for (let i = 0; i < bases.length; i++) {
        let part = wftestPartFor(bases[i])
        if (part != null && !used[part]) {
            used[part] = true
            return $BuiltInRegistries.BLOCK.get($ResourceLocation.parse(part)).defaultBlockState()
        }
    }
    for (let i = 0; i < bases.length; i++) {
        let first = bases[i].getFirstCandidate()
        if (first.isPresent() && wftestPartFor(bases[i]) == null) return first.get().getBlockState()
    }
    return null
}

// AbstractStructureHelper.populate not callable: Rhino copies its generic Map argument into an immutable one.
function wftestBuild(level, controllerId, origin) {
    level.setBlockAndUpdate(origin, $BuiltInRegistries.BLOCK.get($ResourceLocation.parse(controllerId)).defaultBlockState())
    let controller = $MetaMachine.getMachine(level, origin)
    let pattern = controller.getStructurePatterns().get('main')
    let slices = new $Int2IntArrayMap()
    for (let i = 0; i < pattern.getSlices().length; i++) slices.put(i, pattern.getSlices()[i].getMinRepeats())
    let helper = $StructureHelper.blockPattern(slices)
    let front = controller.getFrontFacing(), up = controller.getUpwardsFacing(), flip = controller.isFlipped()
    let dims = pattern.getDimensions()
    let n = Math.max(dims[0], dims[1], dims[2])
    let shape = []
    let local = null
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
        let pos = new $BlockPos(x, y, z)
        let multi = helper.getPredicateFromPos(pattern, pos, front, up, flip)
        if (multi.isAir() || multi.isAny()) continue
        if (multi.isController()) { local = pos; continue }
        shape.push([pos, multi])
    }
    let used = {}
    let placed = []
    shape.forEach(e => {
        let state = wftestPick(e[1], used)
        if (state == null) return
        let at = origin.offset(e[0].getX() - local.getX(), e[0].getY() - local.getY(), e[0].getZ() - local.getZ())
        level.setBlockAndUpdate(at, state)
        placed.push(at)
    })
    return { controller: controller, placed: placed }
}

function wftestFeed(level, c) {
    let items = $RecipeHelper.getInputItems(c.recipe)
    let fluids = $RecipeHelper.getInputFluids(c.recipe)
    c.placed.forEach(pos => {
        let m = $MetaMachine.getMachine(level, pos)
        if (m == null) return
        let id = wftestBlockId(level.getBlockState(pos))
        if (id.endsWith('input_bus')) {
            for (let i = 0; i < items.size(); i++) m.getInventory().setStackInSlot(i, items.get(i).copy())
        } else if (id.endsWith('energy_input_hatch')) {
            c.energy = m
        } else if (id.endsWith('input_hatch')) {
            fluids.forEach(f => m.tank.fill(f.copy(), $FluidAction.EXECUTE))
        }
    })
}

function wftestStatus(level, c) {
    let logic = c.controller.getRecipeLogic()
    let out = `formed=${c.controller.isFormed()} status=${logic.getStatus()} progress=${logic.getProgress()}/${logic.getMaxProgress()}`
    let spawn = c.controller.getSpawnPos()
    let box = $VehicleCatalogue.footprint($ResourceLocation.parse(c.vehicle), $Vec3.atBottomCenterOf(spawn), c.controller.getSpawnYaw(), 4).orElse(null)
    if (box == null) return `${out} unknown vehicle ${c.vehicle}`
    let blockers = {}
    for (let x = Math.floor(box.minX); x < box.maxX; x++) for (let y = Math.floor(box.minY); y < box.maxY; y++)
        for (let z = Math.floor(box.minZ); z < box.maxZ; z++) {
            let pos = new $BlockPos(x, y, z)
            let state = level.getBlockState(pos)
            if (state.isAir()) continue
            let id = wftestBlockId(state)
            blockers[id] = (blockers[id] || 0) + 1
        }
    out += ` spawn=${spawn.getX() - c.origin.getX()},${spawn.getY() - c.origin.getY()},${spawn.getZ() - c.origin.getZ()} blockers=${JSON.stringify(blockers)}`
    c.placed.forEach(pos => {
        if (!wftestBlockId(level.getBlockState(pos)).endsWith('input_bus')) return
        let inv = $MetaMachine.getMachine(level, pos).getInventory()
        let items = []
        for (let i = 0; i < inv.getSlots(); i++) if (!inv.getStackInSlot(i).isEmpty()) items.push(String(inv.getStackInSlot(i)))
        out += ` bus=[${items.join(', ')}]`
    })
    return out
}

ServerEvents.commandRegistry(event => {
    const { commands: Commands } = event
    event.register(Commands.literal('wftest').requires(s => s.hasPermission(2))
        .then(Commands.literal('vehicles').executes(ctx => {
            let server = ctx.source.server
            let level = server.overworld()
            let recipes = []
            WFTEST_FACTORIES.forEach(factory => {
                let type = $VehicleFactoryRecipes.byName(factory)
                server.getRecipeManager().getAllRecipesFor(type).forEach(h => recipes.push([factory, h]))
            })
            wftestCases = []
            recipes.forEach((r, i) => {
                let x = i * WFTEST_SPACING
                server.runCommandSilent(`forceload add ${x - 32} ${WFTEST_Z - 32} ${x + 32} ${WFTEST_Z + 32}`)
                let out = $RecipeHelper.getOutputItems(r[1].value()).get(0)
                wftestCases.push({
                    factory: r[0], id: String(r[1].id()), recipe: r[1].value(),
                    vehicle: String($PackagedVehicleItem.getVehicleId(out)),
                    origin: new $BlockPos(x, WFTEST_Y, WFTEST_Z), stage: 'build', wait: 40,
                })
            })
            wftestLog(server, `${wftestCases.length} vehicle recipes`)
            return wftestCases.length
        })))
})

ServerEvents.tick(event => {
    if (wftestCases.length == 0) return
    let server = event.server
    let level = server.overworld()
    let open = 0
    wftestCases.forEach(c => {
        if (c.stage == 'pass' || c.stage == 'fail') return
        open++
        if (--c.wait > 0) return
        try {
            if (c.stage == 'build') {
                let o = c.origin
                for (let y = o.getY() - 4; y < o.getY() + 32; y += 12)
                    server.runCommandSilent(`fill ${o.getX() - 24} ${y} ${o.getZ() - 24} ${o.getX() + 24} ${y + 11} ${o.getZ() + 24} air`)
                server.runCommandSilent(`kill @e[type=!player,x=${o.getX() - 24},y=${o.getY() - 8},z=${o.getZ() - 24},dx=48,dy=48,dz=48]`)
                let built = wftestBuild(level, `wfcore:${c.factory}`, c.origin)
                c.controller = built.controller
                c.placed = built.placed
                c.stage = 'feed'
                c.wait = 20
            } else if (c.stage == 'feed') {
                c.controller.checkAndFormStructure()
                wftestFeed(level, c)
                c.stage = 'run'
                c.wait = 20
                c.deadline = c.recipe.duration + WFTEST_GRACE
            } else if (c.stage == 'run') {
                c.wait = 20
                c.deadline -= 20
                if (c.energy) c.energy.energyContainer.setEnergyStored(c.energy.energyContainer.getEnergyCapacity())
                let o = c.origin
                let box = new $AABB(o.getX() - 40, o.getY() - 40, o.getZ() - 40, o.getX() + 40, o.getY() + 40, o.getZ() + 40)
                let found = level.getEntitiesOfClass($AbstractVehicle, box)
                let hit = found.stream().filter(v => String(v.getVehicleId()) == c.vehicle).findFirst()
                if (hit.isPresent()) {
                    let p = hit.get().position()
                    c.stage = 'pass'
                    wftestLog(server, `PASS ${c.id} @ ${c.factory}: ${c.vehicle} at ${p.x().toFixed(1)} ${p.y().toFixed(1)} ${p.z().toFixed(1)}`)
                } else if (c.deadline <= 0) {
                    c.stage = 'fail'
                    wftestLog(server, `FAIL ${c.id} @ ${c.factory}: no ${c.vehicle}; ${wftestStatus(level, c)}`)
                }
            }
        } catch (e) {
            wftestLog(server, `FAIL ${c.id} @ ${c.factory} (${c.stage}): ${e}`)
            let t = e.javaException
            if (t) for (let i = 0; i < Math.min(8, t.getStackTrace().length); i++) console.info(`  at ${t.getStackTrace()[i]}`)
            c.stage = 'fail'
        }
    })
    if (open == 0) {
        let pass = wftestCases.filter(c => c.stage == 'pass').length
        wftestLog(server, `done: ${pass}/${wftestCases.length} passed`)
        wftestCases = []
    }
})

const WFTEST_ENERGY_X = -400
const WFTEST_ENERGY_TICKS = 100

let wftestEnergy = []

function wftestSummon(level, pos, vehicle) {
    let at = new $Vec3(pos.getX() + 0.5, pos.getY() + 1, pos.getZ() + 0.5)
    if (!$VehicleCatalogue.summon(level, at, 0, $ResourceLocation.parse(vehicle))) throw `summon failed: ${vehicle}`
    let v = level.getEntitiesOfClass($AbstractVehicle, new $AABB(at, at).inflate(2)).get(0)
    v.setEnergy(0)
    return v
}

function wftestFuelCase(level, pos) {
    // Drum flush in a floor: lone drum => hull tips off it.
    level.server.runCommandSilent(`fill ${pos.getX() - 4} ${pos.getY()} ${pos.getZ() - 4} ${pos.getX() + 4} ${pos.getY()} ${pos.getZ() + 4} minecraft:stone`)
    level.setBlockAndUpdate(pos, $BuiltInRegistries.BLOCK.get($ResourceLocation.parse('gtceu:steel_drum')).defaultBlockState())
    let drum = level.getCapability($Capabilities.FluidHandler.BLOCK, pos, $Direction.UP)
    let diesel = $BuiltInRegistries.FLUID.get($ResourceLocation.parse('gtceu:diesel'))
    drum.fill(new $FluidStack(diesel, 16000), $FluidAction.EXECUTE)
    let v = wftestSummon(level, pos, 'combinedassault:humvee')
    return {
        name: 'fuel humvee <- gtceu:steel_drum diesel', vehicle: v,
        check: () => {
            let spec = v.fuelSpec()
            let got = []
            if (String(v.fuelId()) != 'gtceu:diesel') got.push(`fuel=${v.fuelId()}`)
            if (!(v.rawEnergy() > 0)) got.push(`energy=${v.rawEnergy()}`)
            let gasoline = spec.efficiencyOf($BuiltInRegistries.FLUID.get($ResourceLocation.parse('gtceu:gasoline')))
            if (Math.abs(gasoline - 3.33) > 1e-3) got.push(`gasoline eff=${gasoline}`)
            if (!spec.accepts($BuiltInRegistries.FLUID.get($ResourceLocation.parse('gtceu:high_octane_gasoline')))) got.push('HOG refused')
            return [got, `fuel=${v.fuelId()} energy=${v.rawEnergy()}/${v.energyInfo.capacityUnits()} drum=${drum.getFluidInTank(0).getAmount()}mB dy=${v.getY() - pos.getY()} dx=${v.getX() - pos.getX()} dz=${v.getZ() - pos.getZ()}`]
        },
    }
}

function wftestEuCase(level, pos) {
    let block = $BuiltInRegistries.BLOCK.get($ResourceLocation.parse('gtceu:hv_energy_output_hatch'))
    level.setBlockAndUpdate(pos, block.defaultBlockState().setValue(block.getRotationState().property, $Direction.UP))
    let hatch = $MetaMachine.getMachine(level, pos).energyContainer
    hatch.setEnergyStored(hatch.getEnergyCapacity())
    let start = hatch.getEnergyStored()
    let v = wftestSummon(level, pos, 'combinedassault:mavic')
    return {
        name: 'EU mavic <- gtceu:hv_energy_output_hatch', vehicle: v,
        check: () => {
            let got = []
            if (!v.isElectric()) got.push('not electric')
            if (!(v.energyBuffer().getEnergyStored() > 0)) got.push(`charge=${v.energyBuffer().getEnergyStored()}`)
            if (!(hatch.getEnergyStored() < start)) got.push('hatch not drained')
            let cap = level.getCapability($GTCapability.CAPABILITY_ENERGY_CONTAINER, pos, $Direction.UP)
            let below = $BlockPos.containing(v.position()).below()
            let probe = `cap=${cap != null} out=${cap != null && cap.outputsEnergy($Direction.UP)} below=${below.getY() - pos.getY()} gt=${$GregTechCompat.isAvailable()} raw=${v.rawEnergy()}/${v.energyInfo.capacityUnits()}`
            if (got.length > 0) probe += ` direct=${$GregTechCompat.pullFromBlock(v, level, pos, $Direction.UP, 100)}`
            return [got, `charge=${v.energyBuffer().getEnergyStored()}/${v.energyInfo.feCapacity()} FE hatch=${hatch.getEnergyStored()}/${start} EU ${probe}`]
        },
    }
}

ServerEvents.commandRegistry(event => {
    const { commands: Commands } = event
    event.register(Commands.literal('wftest').requires(s => s.hasPermission(2))
        .then(Commands.literal('energy').executes(ctx => {
            let server = ctx.source.server
            let level = server.overworld()
            server.runCommandSilent(`forceload add ${WFTEST_ENERGY_X - 16} ${WFTEST_Z - 16} ${WFTEST_ENERGY_X + 16} ${WFTEST_Z + 16}`)
            let fuel = new $BlockPos(WFTEST_ENERGY_X, WFTEST_Y, WFTEST_Z)
            let eu = new $BlockPos(WFTEST_ENERGY_X, WFTEST_Y, WFTEST_Z + 12)
            wftestEnergy = [{ wait: 20, make: () => wftestFuelCase(level, fuel) }, { wait: 20, make: () => wftestEuCase(level, eu) }]
            wftestLog(server, `${wftestEnergy.length} energy cases`)
            return wftestEnergy.length
        })))
})

ServerEvents.tick(event => {
    if (wftestEnergy.length == 0) return
    let server = event.server
    let open = 0
    wftestEnergy.forEach(c => {
        if (c.done) return
        open++
        if (--c.wait > 0) return
        try {
            if (!c.test) {
                c.test = c.make()
                c.wait = WFTEST_ENERGY_TICKS
                return
            }
            let r = c.test.check()
            c.done = true
            c.pass = r[0].length == 0
            wftestLog(server, `${c.pass ? 'PASS' : 'FAIL'} ${c.test.name}: ${r[1]}${c.pass ? '' : ' [' + r[0].join('; ') + ']'}`)
            c.test.vehicle.discard()
        } catch (e) {
            c.done = true
            wftestLog(server, `FAIL ${c.test ? c.test.name : 'setup'}: ${e}`)
        }
    })
    if (open == 0) {
        wftestLog(server, `done: ${wftestEnergy.filter(c => c.pass).length}/${wftestEnergy.length} passed`)
        wftestEnergy = []
    }
})
