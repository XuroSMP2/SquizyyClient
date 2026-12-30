package de.squizyy.client.mixin;

import de.squizyy.client.Freelook;
import net.minecraft.client.Minecraft;
import net.minecraft.world.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Entity.class)
public class EntityMixin {
    // Während der freien Kamera dreht die Maus nur die Kamera, nicht die Figur.
    @Inject(method = "turn", at = @At("HEAD"), cancellable = true)
    private void squizyy$turn(double dx, double dy, CallbackInfo ci) {
        if (Freelook.active() && (Object) this == Minecraft.getInstance().player) {
            Freelook.turn(dx, dy);
            ci.cancel();
        }
    }
}
