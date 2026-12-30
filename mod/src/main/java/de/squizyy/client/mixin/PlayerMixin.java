package de.squizyy.client.mixin;

import de.squizyy.client.Ranks;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Player.class)
public class PlayerMixin {
    // Rang über dem Kopf. Nur auf der Client-Seite, damit Servernachrichten unberührt bleiben.
    @Inject(method = "getDisplayName", at = @At("RETURN"), cancellable = true)
    private void squizyy$rank(CallbackInfoReturnable<Component> cir) {
        Player player = (Player) (Object) this;
        if (player.level().isClientSide()) cir.setReturnValue(Ranks.decorate(player.getGameProfile().name(), cir.getReturnValue()));
    }
}
