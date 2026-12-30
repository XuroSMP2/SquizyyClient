package de.squizyy.client.mixin;

import de.squizyy.client.Capes;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.world.entity.player.PlayerSkin;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(AbstractClientPlayer.class)
public class AbstractClientPlayerMixin {
    @Inject(method = "getSkin", at = @At("RETURN"), cancellable = true)
    private void squizyy$cape(CallbackInfoReturnable<PlayerSkin> cir) {
        PlayerSkin skin = Capes.apply((AbstractClientPlayer) (Object) this, cir.getReturnValue());
        if (skin != cir.getReturnValue()) cir.setReturnValue(skin);
    }
}
