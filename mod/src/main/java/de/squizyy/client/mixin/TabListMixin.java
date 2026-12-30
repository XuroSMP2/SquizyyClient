package de.squizyy.client.mixin;

import de.squizyy.client.Ranks;
import net.minecraft.client.gui.components.PlayerTabOverlay;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(PlayerTabOverlay.class)
public class TabListMixin {
    @Inject(method = "getNameForDisplay", at = @At("RETURN"), cancellable = true)
    private void squizyy$rank(PlayerInfo info, CallbackInfoReturnable<Component> cir) {
        cir.setReturnValue(Ranks.decorate(info.getProfile().name(), cir.getReturnValue()));
    }
}
