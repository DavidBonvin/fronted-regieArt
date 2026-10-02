<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=false; section>
    <#if section = "form">
    <div class="ra-panel-title-block">
      <h2 class="ra-panel-title">Une erreur est survenue</h2>
      <p class="ra-panel-subtitle">${kcSanitize(message.summary)?no_esc}</p>
    </div>
    <#if client?? && client.baseUrl?has_content>
        <a class="ra-primary-btn ra-btn-link" href="${client.baseUrl}">Retour à l’application</a>
    </#if>
    </#if>
</@layout.registrationLayout>
