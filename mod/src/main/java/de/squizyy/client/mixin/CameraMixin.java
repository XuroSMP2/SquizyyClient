package de.squizyy.client.mixin;

import de.squizyy.client.Freelook;
import net.minecraft.client.Camera;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyArgs;
import org.spongepowered.asm.mixin.injection.invoke.arg.Args;

@Mixin(Camera.class)
public class CameraMixin {
    @ModifyArgs(method = "setup", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/Camera;setRotation(FF)V"))
    private void squizyy$freelook(Args args) {
        if (!Freelook.active()) return;
        args.set(0, Freelook.yaw());
        args.set(1, Freelook.pitch());
    }
}
