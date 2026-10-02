<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=false; section>
    <#if section = "form">
    <div class="ra-panel-title-block">
      <h2 class="ra-panel-title">${message.summary}</h2>
    </div>
    <#if requiredActions??>
        <ul>
        <#list requiredActions as reqActionItem>
            <li class="ra-panel-subtitle">${msg("requiredAction.${reqActionItem}")}</li>
        </#list>
        </ul>
    </#if>

    <#if skipLink??>
    <#else>
        <#if pageRedirectUri?has_content>
            <a class="ra-anchor" href="${pageRedirectUri}">Retour à l’application</a>
        <#elseif actionUri?has_content>
            <a class="ra-anchor" href="${actionUri}">Continuer</a>
        <#elseif (client.baseUrl)?has_content>
            <a class="ra-anchor" href="${client.baseUrl}">Retour à l’application</a>
        </#if>
    </#if>
    </#if>
</@layout.registrationLayout>
