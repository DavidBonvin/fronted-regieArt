<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true; section>
    <#if section = "form">
    <div class="ra-panel-title-block">
      <h2 class="ra-panel-title">Créer un nouveau mot de passe</h2>
      <p class="ra-panel-subtitle">Choisissez un mot de passe sécurisé pour votre compte RégieArt.</p>
    </div>

    <form id="kc-passwd-update-form" class="ra-form" action="${url.loginAction}" method="post">
        <input type="text" id="username" name="username" value="${username!''}" autocomplete="username" readonly style="display:none" />

        <div class="ra-field">
            <label for="password-new" class="ra-label">Nouveau mot de passe</label>
            <div class="ra-input-wrap">
                <input type="password" id="password-new" name="password-new" class="ra-input"
                       autofocus autocomplete="new-password" placeholder="••••••••••" />
            </div>
        </div>

        <div class="ra-field">
            <label for="password-confirm" class="ra-label">Confirmer le mot de passe</label>
            <div class="ra-input-wrap">
                <input type="password" id="password-confirm" name="password-confirm" class="ra-input"
                       autocomplete="new-password" placeholder="••••••••••" />
            </div>
        </div>

        <#if messagesPerField.existsError('password','password-confirm')>
            <p class="ra-error" role="alert">${kcSanitize(messagesPerField.getFirstError('password','password-confirm'))?no_esc}</p>
        </#if>

        <div class="ra-form" style="flex-direction: row; gap: 12px;">
            <#if isAppInitiatedAction??>
                <button class="ra-secondary-btn" type="submit" name="cancel-aia" value="true">Annuler</button>
            </#if>
            <button class="ra-primary-btn" type="submit">METTRE À JOUR</button>
        </div>
    </form>
    </#if>
</@layout.registrationLayout>
