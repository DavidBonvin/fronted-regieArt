<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=!messagesPerField.existsError('username','password'); section>
    <#if section = "form">
    <div class="ra-panel-title-block">
      <h2 class="ra-panel-title">Se connecter</h2>
      <p class="ra-panel-subtitle">Accédez à votre espace RégieArt.</p>
    </div>

    <form id="kc-form-login" onsubmit="login.disabled = true; return true;" action="${url.loginAction}" method="post" class="ra-form">
        <div class="ra-field">
            <label for="username" class="ra-label">
                <#if !realm.loginWithEmailAllowed>Nom d’utilisateur<#elseif !realm.registrationEmailAsUsername>Nom d’utilisateur ou e-mail<#else>Adresse e-mail</#if>
            </label>
            <div class="ra-input-wrap">
                <input tabindex="1" id="username" class="ra-input" name="username" value="${(login.username!'')}"
                       type="text" autofocus autocomplete="username" placeholder="votre@email.com" />
            </div>
        </div>

        <div class="ra-field">
            <label for="password" class="ra-label">Mot de passe</label>
            <div class="ra-input-wrap">
                <input tabindex="2" id="password" class="ra-input" name="password" type="password"
                       autocomplete="current-password" placeholder="••••••••••" />
            </div>
        </div>

        <#if messagesPerField.existsError('username','password')>
            <p class="ra-error" role="alert">${kcSanitize(messagesPerField.getFirstError('username','password'))?no_esc}</p>
        </#if>

        <div class="ra-row-between">
            <#if realm.rememberMe && !usernameHidden??>
                <label class="ra-check-label">
                    <input tabindex="3" id="rememberMe" name="rememberMe" type="checkbox" class="ra-check" <#if login.rememberMe??>checked</#if>>
                    <span>Se souvenir de moi</span>
                </label>
            </#if>
            <#if realm.resetPasswordAllowed>
                <a tabindex="5" class="ra-anchor" href="${url.loginResetCredentialsUrl}">Mot de passe oublié ?</a>
            </#if>
        </div>

        <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>/>
        <button tabindex="4" class="ra-primary-btn" name="login" id="kc-login" type="submit">SE CONNECTER</button>
    </form>

    <#if realm.password && social.providers?? && social.providers?has_content>
        <div class="ra-divider"><span class="ra-divider-line"></span><span class="ra-divider-label">OU</span><span class="ra-divider-line"></span></div>
        <#list social.providers as p>
            <a href="${p.loginUrl}" id="zocial-${p.alias}" class="ra-social-btn"><span>Continuer avec ${p.displayName}</span></a>
        </#list>
    </#if>

    <#if realm.password && realm.registrationAllowed && !registrationDisabled??>
        <p class="ra-login-link">
            Pas encore de compte ?
            <a tabindex="6" href="${url.registrationUrl}" class="ra-anchor">Créer un compte</a>
        </p>
    </#if>
    </#if>
</@layout.registrationLayout>
