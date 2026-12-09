<script setup>
import { ref, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';

import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import Message from 'primevue/message';

import { login } from '@/services/authApi.js';
import { getDailyGreeting } from '@/utils/dailyGreeting.js';

import { usePlatformBranding } from '@/composables/usePlatformBranding.js';

const { title, logoSrc, hideUnavailableLogo } = usePlatformBranding();
const dailyGreeting = getDailyGreeting();

const TEXTS = {
    usernameLabel: 'E-Mail',
    passwordLabel: 'Passwort',
    submitLabel: 'Anmelden',
    validationError: 'Bitte E-Mail und Passwort eingeben.',
    genericError: 'Anmeldung fehlgeschlagen.',
};

const router = useRouter();
const route = useRoute();

const form = reactive({ username: '', password: '' });
const submitting = ref(false);
const errorMessage = ref('');

const onSubmit = async () => {
    errorMessage.value = '';

    if (!form.username.trim() || !form.password) {
        errorMessage.value = TEXTS.validationError;
        return;
    }

    submitting.value = true;
    try {
        await login({ username: form.username, password: form.password });

        const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
        await router.replace(redirect);
    } catch (err) {
        errorMessage.value = err?.message || TEXTS.genericError;
    } finally {
        submitting.value = false;
    }
};
</script>

<template>
    <main class="login">
        <form class="login__card" @submit.prevent="onSubmit">
            <img v-if="logoSrc" class="login__logo" :src="logoSrc" alt="" @error="hideUnavailableLogo" />

            <div class="login__heading">
                <h1 class="login__title">{{ title }}</h1>
                <p v-if="title !== 'Admin-Panel'" class="login__subtitle">Admin-Panel</p>
            </div>

            <Message v-if="errorMessage" severity="error" :closable="false" class="login__error">
                {{ errorMessage }}
            </Message>

            <div class="login__fields">
                <div class="admin-field">
                    <label for="login_username">{{ TEXTS.usernameLabel }}</label>
                    <InputGroup>
                        <InputGroupAddon><i class="pi pi-user" aria-hidden="true"></i></InputGroupAddon>
                        <InputText id="login_username" v-model="form.username" autocomplete="username"
                            :disabled="submitting" fluid />
                    </InputGroup>
                </div>

                <div class="admin-field">
                    <label for="login_password">{{ TEXTS.passwordLabel }}</label>
                    <InputGroup>
                        <InputGroupAddon><i class="pi pi-lock" aria-hidden="true"></i></InputGroupAddon>
                        <Password inputId="login_password" v-model="form.password" :feedback="false" toggleMask
                            autocomplete="current-password" :disabled="submitting" fluid />
                    </InputGroup>
                </div>
            </div>

            <Button type="submit" :label="TEXTS.submitLabel" icon="pi pi-sign-in" :loading="submitting"
                class="login__submit" />

        </form>

        <p class="login__greeting">{{ dailyGreeting }}</p>
    </main>
</template>

<style lang="scss" scoped>
.login {
    position: relative;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem;
    background-color: var(--app-background);

    &__card {
        width: 100%;
        max-width: 380px;
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        padding: 2.5rem 2rem;
        background-color: var(--p-content-background);
        border-radius: var(--radius-1);
        box-shadow: 0 10px 30px var(--app-shadow);
    }

    &__logo {
        height: 72px;
        align-self: center;
        object-fit: contain;
    }

    &__heading {
        text-align: center;
    }

    &__title {
        margin: 0;
        font-size: 1.35rem;
        color: var(--p-primary-color);
    }

    &__subtitle {
        margin: 0.25rem 0 0;
        font-size: 0.85rem;
        color: var(--p-text-muted-color);
    }

    &__greeting {
        position: absolute;
        bottom: 1rem;
        left: 0;
        right: 0;
        margin: 0;
        text-align: center;
        font-size: 0.75rem;
        color: var(--p-text-muted-color);
    }

    &__error {
        margin: 0;
    }

    &__fields {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        margin-top: 0.25rem;

        // Password renders a wrapper element; make it fill the input group.
        :deep(.p-password),
        :deep(.p-password-input) {
            width: 100%;
        }
    }

    &__submit {
        margin-top: 0.25rem;
    }

    &__hint {
        text-align: center;
        font-size: 0.75rem;
        color: var(--p-text-muted-color);
    }
}
</style>
