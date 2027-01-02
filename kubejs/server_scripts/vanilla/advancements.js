const VANILLA_ADVANCEMENTS = {
    adventure: [
        'adventuring_time', 'arbalistic', 'avoid_vibration', 'blowback', 'brush_armadillo', 'bullseye',
        'craft_decorated_pot_using_only_sherds', 'crafters_crafting_crafters', 'fall_from_world_height',
        'hero_of_the_village', 'honey_block_slide', 'kill_all_mobs', 'kill_a_mob', 'kill_mob_near_sculk_catalyst',
        'lighten_up', 'lightning_rod_with_villager_no_fire', 'minecraft_trials_edition', 'ol_betsy', 'overoverkill',
        'play_jukebox_in_meadows', 'read_power_of_chiseled_bookshelf', 'revaulting', 'root', 'salvage_sherd',
        'shoot_arrow', 'sleep_in_bed', 'sniper_duel', 'spyglass_at_dragon', 'spyglass_at_ghast', 'spyglass_at_parrot',
        'summon_iron_golem', 'throw_trident', 'totem_of_undying', 'trade', 'trade_at_world_height',
        'trim_with_all_exclusive_armor_patterns', 'trim_with_any_armor_pattern', 'two_birds_one_arrow',
        'under_lock_and_key', 'very_very_frightening', 'voluntary_exile', 'walk_on_powder_snow_with_leather_boots',
        'who_needs_rockets', 'whos_the_pillager_now'
    ],
    end: [
        'dragon_breath', 'dragon_egg', 'elytra', 'enter_end_gateway', 'find_end_city', 'kill_dragon', 'levitate',
        'respawn_dragon', 'root'
    ],
    husbandry: [
        'allay_deliver_cake_to_note_block', 'allay_deliver_item_to_player', 'axolotl_in_a_bucket', 'balanced_diet',
        'bred_all_animals', 'breed_an_animal', 'complete_catalogue', 'feed_snifflet', 'fishy_business', 'froglights',
        'kill_axolotl_target', 'leash_all_frog_variants', 'make_a_sign_glow', 'obtain_netherite_hoe',
        'obtain_sniffer_egg', 'plant_any_sniffer_seed', 'plant_seed', 'remove_wolf_armor', 'repair_wolf_armor',
        'ride_a_boat_with_a_goat', 'root', 'safely_harvest_honey', 'silk_touch_nest', 'tactical_fishing',
        'tadpole_in_a_bucket', 'tame_an_animal', 'wax_off', 'wax_on', 'whole_pack'
    ],
    nether: [
        'all_effects', 'all_potions', 'brew_potion', 'charge_respawn_anchor', 'create_beacon', 'create_full_beacon',
        'distract_piglin', 'explore_nether', 'fast_travel', 'find_bastion', 'find_fortress', 'get_wither_skull',
        'loot_bastion', 'netherite_armor', 'obtain_ancient_debris', 'obtain_blaze_rod', 'obtain_crying_obsidian',
        'return_to_sender', 'ride_strider', 'ride_strider_in_overworld_lava', 'root', 'summon_wither',
        'uneasy_alliance', 'use_lodestone'
    ],
    story: [
        'cure_zombie_villager', 'deflect_arrow', 'enchant_item', 'enter_the_end', 'enter_the_nether',
        'follow_ender_eye', 'form_obsidian', 'iron_tools', 'lava_bucket', 'mine_diamond', 'mine_stone', 'obtain_armor',
        'root', 'shiny_gear', 'smelt_iron', 'upgrade_tools'
    ]
}

ServerEvents.generateData('last', event => {
    for (const tab in VANILLA_ADVANCEMENTS) {
        VANILLA_ADVANCEMENTS[tab].forEach(name => event.json(`minecraft:advancement/${tab}/${name}`,
            { 'neoforge:conditions': [{ type: 'neoforge:false' }] }))
    }
})
