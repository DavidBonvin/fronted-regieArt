<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true; section>
    <#if section = "form">
    <div class="ra-panel-title-block">
      <h2 class="ra-panel-title">Créer un nouveau compte</h2>
      <p class="ra-panel-subtitle">Commencez à gérer la logistique de vos concerts.</p>
    </div>

    <form id="kc-register-form" class="ra-form" action="${url.registrationAction}" method="post">
        <div class="ra-field-row">
            <div class="ra-field">
                <label for="firstName" class="ra-label">Prénom</label>
                <input type="text" id="firstName" class="ra-input" name="firstName" value="${(register.formData.firstName!'')}" placeholder="Jean-Pierre" autofocus />
            </div>
            <div class="ra-field">
                <label for="lastName" class="ra-label">Nom de famille</label>
                <input type="text" id="lastName" class="ra-input" name="lastName" value="${(register.formData.lastName!'')}" placeholder="Leblanc" />
            </div>
        </div>

        <div class="ra-field">
            <label for="email" class="ra-label">Adresse e-mail</label>
            <div class="ra-input-wrap">
                <input type="text" id="email" class="ra-input" name="email" value="${(register.formData.email!'')}" autocomplete="email" placeholder="votre@email.com" />
                <span class="ra-input-icon" aria-hidden="true">✉</span>
            </div>
        </div>

        <#if !realm.registrationEmailAsUsername>
        <div class="ra-field">
            <label for="username" class="ra-label">Nom d’utilisateur</label>
            <input type="text" id="username" class="ra-input" name="username" value="${(register.formData.username!'')}" autocomplete="username" />
        </div>
        </#if>

        <div class="ra-field">
            <label for="password" class="ra-label">Mot de passe</label>
            <input type="password" id="password" class="ra-input" name="password" autocomplete="new-password" placeholder="••••••••••" />
        </div>

        <div class="ra-field">
            <label for="password-confirm" class="ra-label">Confirmer le mot de passe</label>
            <input type="password" id="password-confirm" class="ra-input" name="password-confirm" autocomplete="new-password" placeholder="••••••••••" />
        </div>

        <#if messagesPerField.existsError('firstName','lastName','email','username','password','password-confirm')>
            <p class="ra-error" role="alert">${kcSanitize(messagesPerField.getFirstError('firstName','lastName','email','username','password','password-confirm'))?no_esc}</p>
        </#if>

        <button class="ra-primary-btn" type="submit">CRÉER UN COMPTE</button>
    </form>

    <p class="ra-login-link">
        Vous avez déjà un compte ?
        <a class="ra-anchor" href="${url.loginUrl}">Se connecter</a>
    </p>
    </#if>
</@layout.registrationLayout>
