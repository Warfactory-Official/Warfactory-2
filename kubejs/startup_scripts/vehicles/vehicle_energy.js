// CombinedAssault vehicle energy. Startup only: client + server must patch identically.
// Efficiency = GT combustion EU/mB / diesel's 480.
WFVehicles.override('*')
    .fuel('gtceu:high_octane_gasoline', 6.67)
    .fuel('gtceu:gasoline', 3.33)
    .fuel('gtceu:cetane_boosted_diesel', 1.5)
    .fuel('gtceu:diesel', 1.0)
    .fuel('gtceu:light_fuel', 0.67)
    .fuel('gtceu:bio_diesel', 0.53)
    .fuel('#combinedassault:fuel', 1.0)
    .register()

// GT EU: held GT battery, or parked on a GT energy output face.
WFVehicles.override('combinedassault:mavic').electric(20, 2048).register()
