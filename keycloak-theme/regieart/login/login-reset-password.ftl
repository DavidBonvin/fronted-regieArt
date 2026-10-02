<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true; section>
    <#if section = "form">
    <a class="ra-back-link" href="${url.loginUrl}">← Retour à la connexion</a>

    <div class="ra-panel-title-block">
      <h2 class="ra-panel-title">Réinitialiser le mot de passe</h2>
      <p class="ra-panel-subtitle">
        Saisissez l’adresse e-mail associée à votre compte RégieArt.
        Nous vous enverrons les instructions de réinitialisation.
      </p>
    </div>

    <form id="kc-reset-password-form" class="ra-form" action="${url.loginAction}" method="post">
        <div class="ra-field">
            <label for="username" class="ra-label">Adresse e-mail</label>
            <div class="ra-input-wrap">
                <input type="text" id="username" name="username" class="ra-input" autofocus
                       value="${(auth.attemptedUsername!'')}" placeholder="votre@email.com" />
                <span class="ra-input-icon" aria-hidden="true">➜</span>
            </div>
        </div>

        <#if messagesPerField.existsError('username')>
            <p class="ra-error" role="alert">${kcSanitize(messagesPerField.get('username'))?no_esc}</p>
        </#if>

        <button class="ra-primary-btn" type="submit">ENVOYER LES INSTRUCTIONS</button>

        <div class="ra-hint-box">
            ℹ️ Vous recevrez un e-mail de confirmation de Keycloak. Vérifiez votre boîte de réception ou vos spams.
        </div>
    </form>
    </#if>
</@layout.registrationLayout>
