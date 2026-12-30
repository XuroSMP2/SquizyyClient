package de.squizyy.client;

import net.minecraft.client.CameraType;
import net.minecraft.client.Minecraft;
import net.minecraft.util.Mth;

/** Freie Kamera, solange die Taste gehalten wird. */
public final class Freelook {
    private static boolean active;
    private static float yaw, pitch;
    private static CameraType before;

    public static boolean active() { return active; }
    public static float yaw() { return yaw; }
    public static float pitch() { return pitch; }

    public static void turn(double dx, double dy) {
        yaw += (float) dx * 0.15f;
        pitch = Mth.clamp(pitch + (float) dy * 0.15f, -90f, 90f);
    }

    static void update(Minecraft mc, boolean held) {
        boolean wanted = held && mc.player != null && mc.screen == null && Config.on("freelook");
        if (wanted == active) return;
        active = wanted;
        if (wanted) {
            yaw = mc.player.getYRot();
            pitch = mc.player.getXRot();
            before = mc.options.getCameraType();
            mc.options.setCameraType(CameraType.THIRD_PERSON_BACK);
        } else {
            mc.options.setCameraType(before);
        }
    }
}
