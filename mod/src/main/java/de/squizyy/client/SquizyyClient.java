package de.squizyy.client;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.minecraft.client.gui.screens.TitleScreen;

/** Ersetzt den Startbildschirm durch den des SquizyyClient. */
public final class SquizyyClient implements ClientModInitializer {
    @Override public void onInitializeClient() {
        ClientTickEvents.END_CLIENT_TICK.register(mc -> {
            if (mc.screen != null && mc.screen.getClass() == TitleScreen.class) mc.setScreen(new HomeScreen());
        });
    }
}
