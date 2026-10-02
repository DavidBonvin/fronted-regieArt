<#-- RégieArt branded Keycloak login theme layout: split-screen hero (left) + form panel (right),
     matching the app's design system (see apps/desktop/src/features/auth/pages/RegisterPage.module.scss). -->
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html class="${properties.kcHtmlClass!}"<#if realm.internationalizationEnabled> lang="${locale.currentLanguageTag}"</#if>>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>RégieArt</title>
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
</head>
<body class="ra-body ${bodyClass}">
  <div class="ra-root">
    <div class="ra-hero">
      <div class="ra-hero-overlay" aria-hidden="true"></div>
      <div class="ra-hero-content">
        <div class="ra-hero-logo">
          <div class="ra-hero-logo-mark">RA</div>
          <span class="ra-hero-logo-name">RégieArt</span>
        </div>
        <h1 class="ra-hero-tagline">La plateforme de gestion logistique et de production pour les groupes en live.</h1>
        <ul class="ra-hero-features">
          <li class="ra-hero-feature-item"><span class="ra-hero-feature-check">📋</span><span>DaySheets &amp; planning en temps réel</span></li>
          <li class="ra-hero-feature-item"><span class="ra-hero-feature-check">🚐</span><span>Logistique du convoi &amp; des véhicules</span></li>
          <li class="ra-hero-feature-item"><span class="ra-hero-feature-check">💰</span><span>Suivi financier &amp; per diem</span></li>
          <li class="ra-hero-feature-item"><span class="ra-hero-feature-check">🎵</span><span>Répertoire &amp; partitions R2</span></li>
        </ul>
      </div>
    </div>

    <div class="ra-panel">
      <div class="ra-panel-inner">
        <#if displayInfo>
          <div class="ra-panel-header">
            <#nested "info">
          </div>
        </#if>

        <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
          <p class="ra-alert ra-alert-${message.type}" role="alert">
            <#if message.summary?contains("<")>${kcSanitize(message.summary)?no_esc}<#else>${message.summary}</#if>
          </p>
        </#if>

        <#nested "form">

        <#if displayRequiredFields>
          <p class="ra-required-note">${msg("requiredFields")}</p>
        </#if>

        <div class="ra-panel-footer">v1.0.0 Enterprise · Keycloak Auth Protected</div>
      </div>
    </div>
  </div>
</body>
</html>
</#macro>
