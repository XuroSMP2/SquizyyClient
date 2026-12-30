package de.squizyy.client;

import net.minecraft.client.CloudStatus;
import net.minecraft.client.Minecraft;
import net.minecraft.client.Options;
import net.minecraft.server.level.ParticleStatus;

/** Schaltet teure Grafikoptionen ab und stellt sie beim Ausschalten wieder her. */
final class FpsBoost {
    static void toggle(Minecraft mc) {
        Options o = mc.options;
        Config.Boost before = Config.INSTANCE.before;
        if (before == null) {
            before = new Config.Boost();
            before.clouds = o.cloudStatus().get().name();
            before.particles = o.particles().get().name();
            before.shadows = o.entityShadows().get();
            before.blend = o.biomeBlendRadius().get();
            before.simulation = o.simulationDistance().get();
            before.render = o.renderDistance().get();
            Config.INSTANCE.before = before;
            o.cloudStatus().set(CloudStatus.OFF);
            o.particles().set(ParticleStatus.MINIMAL);
            o.entityShadows().set(false);
            o.biomeBlendRadius().set(0);
            o.simulationDistance().set(5);
            o.renderDistance().set(Math.min(before.render, 8));
        } else {
            o.cloudStatus().set(CloudStatus.valueOf(before.clouds));
            o.particles().set(ParticleStatus.valueOf(before.particles));
            o.entityShadows().set(before.shadows);
            o.biomeBlendRadius().set(before.blend);
            o.simulationDistance().set(before.simulation);
            o.renderDistance().set(before.render);
            Config.INSTANCE.before = null;
        }
        o.save();
        Config.save();
    }
}
