package de.squizyy.client;

import com.mojang.blaze3d.platform.NativeImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.core.ClientAsset;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.player.PlayerSkin;

public final class Capes {
    private static final String[] BUILT_IN = {"galaxy", "neon", "nebel", "nacht"};
    private static final Identifier CUSTOM = Draw.id("custom_cape");
    private static boolean custom;

    static void loadCustom(Minecraft mc) {
        Path file = FabricLoader.getInstance().getConfigDir().resolve("squizyyclient/cape.png");
        try {
            Files.createDirectories(file.getParent());
            if (!Files.exists(file)) return;
            try (InputStream in = Files.newInputStream(file)) {
                NativeImage image = NativeImage.read(in);
                mc.getTextureManager().register(CUSTOM, new DynamicTexture(() -> "squizyy_cape", image));
                custom = true;
            }
        } catch (IOException e) {
            System.err.println("[SquizyyClient] cape.png nicht lesbar: " + e);
        }
    }

    static String[] available() {
        if (!custom) return BUILT_IN;
        return new String[]{"galaxy", "neon", "nebel", "nacht", "eigenes"};
    }

    static String name(String id) {
        return switch (id) {
            case "galaxy" -> "Galaxy";
            case "neon" -> "Neon S";
            case "nebel" -> "Nebel";
            case "nacht" -> "Nacht";
            case "eigenes" -> "Eigenes";
            default -> "Ohne";
        };
    }

    static Identifier texture(String id) {
        if (id.equals("eigenes")) return custom ? CUSTOM : null;
        for (String known : BUILT_IN)
            if (known.equals(id)) return Draw.id("textures/capes/" + id + ".png");
        return null;
    }

    public static PlayerSkin apply(AbstractClientPlayer player, PlayerSkin skin) {
        if (player != Minecraft.getInstance().player) return skin;
        Identifier texture = texture(Config.INSTANCE.cape);
        if (texture == null) return skin;
        return skin.with(PlayerSkin.Patch.create(Optional.empty(), Optional.of(new ClientAsset.ResourceTexture(texture, texture)), Optional.empty(), Optional.empty()));
    }
}
