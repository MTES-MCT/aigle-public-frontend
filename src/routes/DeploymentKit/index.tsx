import React, { useState } from 'react';

import { fr } from '@codegouvfr/react-dsfr';
import { Alert } from '@codegouvfr/react-dsfr/Alert';
import { Breadcrumb } from '@codegouvfr/react-dsfr/Breadcrumb';
import { Button } from '@codegouvfr/react-dsfr/Button';
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox';
import { Input } from '@codegouvfr/react-dsfr/Input';
import { Select } from '@codegouvfr/react-dsfr/Select';
import { isEmail, useForm } from '@mantine/form';
import { DownloadButton } from '../../components/Blocks';
import Layout from '../../components/Layout';
import { DEPLOYMENT_KIT_FILE, getHref, ROUTES_MAP } from '../../constants/routes';
import { BREVO_DEPLOYMENT_KIT_FORM_URL } from '../../constants/urls';

interface FormValues {
    lastName: string;
    firstName: string;
    organization: string;
    administrationType: string;
    email: string;
    consent: boolean;
}

type Contact = Omit<FormValues, 'consent'>;

const MAX_LENGTH = 200;

/** Valeurs de la liste « Votre administration » du formulaire Brevo : elles doivent rester identiques à celles de Brevo. */
const ADMINISTRATION_TYPES = [
    { value: 'ddt_m', label: 'DDT-M' },
    { value: 'collectivite_territoriale', label: 'Collectivité territoriale' },
    { value: 'communaute_de_communes', label: 'Communauté de communes' },
    { value: 'communaute_d_agglomeration', label: 'Communauté d’agglomération' },
    { value: 'communaute_urbaine', label: 'Communauté urbaine' },
    { value: 'metropole', label: 'Métropole' },
    { value: 'autre', label: 'Autre' },
];

const required = (message: string) => (value: string) => (value.trim() ? null : message);

/**
 * Envoie la demande au formulaire Brevo dédié comme le fait son propre script (`?isAjax=1`, réponse JSON) :
 * Brevo enregistre le contact et notifie l’équipe. Tous ses champs sont obligatoires : une demande incomplète
 * est ignorée par Brevo, qui répond pourtant `{"success": true}`.
 */
const submitToBrevo = async ({ lastName, firstName, organization, administrationType, email }: Contact) => {
    if (!BREVO_DEPLOYMENT_KIT_FORM_URL) {
        console.warn('VITE_BREVO_DEPLOYMENT_KIT_FORM_URL non configurée : aucune notification envoyée.');
        return;
    }
    const body = new FormData();
    body.append('NOM', lastName);
    body.append('PRENOM', firstName);
    body.append('COMPANY:name', organization);
    body.append('COMPANY:type_d_administration__nouveau', administrationType);
    body.append('EMAIL', email);
    body.append('email_address_check', '');
    body.append('locale', 'fr');
    const response = await fetch(`${BREVO_DEPLOYMENT_KIT_FORM_URL}?isAjax=1`, { method: 'POST', body });
    const result = await response.json();
    if (!response.ok || !result.success) {
        throw new Error(`Brevo a refusé la demande : ${JSON.stringify(result)}`);
    }
};

const Component: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(false);

    const form = useForm<FormValues>({
        initialValues: {
            lastName: '',
            firstName: '',
            organization: '',
            administrationType: '',
            email: '',
            consent: false,
        },
        validate: {
            lastName: required('Veuillez renseigner votre nom'),
            firstName: required('Veuillez renseigner votre prénom'),
            organization: required('Veuillez renseigner votre structure'),
            administrationType: required('Veuillez choisir votre administration'),
            email: isEmail('Veuillez renseigner une adresse e-mail valide'),
            consent: (value) => (value ? null : 'Veuillez accepter le traitement de vos données personnelles'),
        },
    });

    const handleSubmit = async ({ lastName, firstName, organization, administrationType, email }: FormValues) => {
        setLoading(true);
        setError(false);
        try {
            await submitToBrevo({
                lastName: lastName.trim(),
                firstName: firstName.trim(),
                organization: organization.trim(),
                administrationType,
                email: email.trim(),
            });
            setSuccess(true);
        } catch (e) {
            console.error(e);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout routeId="deploymentKit">
            <div className={fr.cx('fr-container', 'fr-pt-4w')}>
                <Breadcrumb
                    currentPageLabel={ROUTES_MAP.deploymentKit.title}
                    homeLinkProps={{ href: getHref('home') }}
                    segments={[]}
                />
                <h1>{ROUTES_MAP.deploymentKit.title}</h1>
            </div>
            <div className={fr.cx('fr-container', 'fr-pb-6w')}>
                <h2>
                    Ce kit accompagne votre DDT, DDTM ou DEAL dans le déploiement d’Aigle et de Lucca sur votre
                    territoire
                </h2>
                <p>
                    <strong>De la lettre d’engagement du préfet jusqu’à l’autonomie de vos équipes</strong>, découvrez
                    nos conseils pour déployer Aigle ou Lucca dans votre département.
                    <br />
                    Notre kit découpe le déploiement en six phases : cadrage, préparation du territoire, formation,
                    expérimentation avec un groupe pilote, ouverture par vagues aux autres collectivités, puis animation
                    dans la durée. Pour chaque phase, vous y trouverez les actions à mener et les jalons attendus.
                </p>
                <p>
                    <strong>L’objectif est de vous éviter les écueils les plus fréquents,</strong> comme des
                    collectivités embarquées trop tôt ou des équipes saturées, et de construire un usage réel avant de
                    déployer les outils sur l’ensemble de votre territoire.
                </p>

                {success ? (
                    <>
                        <Alert
                            severity="success"
                            title="Merci pour votre demande !"
                            description="Vous pouvez dès à présent télécharger le kit de déploiement d’Aigle et de Lucca. Notre équipe reste à votre disposition pour vous accompagner."
                            className={fr.cx('fr-mb-4w')}
                        />
                        <DownloadButton
                            label="Télécharger le kit de déploiement"
                            detail={DEPLOYMENT_KIT_FILE.detail}
                            href={DEPLOYMENT_KIT_FILE.url}
                        />
                    </>
                ) : (
                    <form onSubmit={form.onSubmit(handleSubmit)} noValidate>
                        {error && (
                            <Alert
                                severity="error"
                                title="L’envoi du formulaire a échoué"
                                description="Vérifiez votre connexion internet puis réessayez. Si le problème persiste, contactez-nous."
                                className={fr.cx('fr-mb-3w')}
                            />
                        )}
                        <Input
                            label="Votre nom"
                            state={form.errors.lastName ? 'error' : 'default'}
                            stateRelatedMessage={form.errors.lastName}
                            nativeInputProps={{
                                autoComplete: 'family-name',
                                required: true,
                                maxLength: MAX_LENGTH,
                                ...form.getInputProps('lastName'),
                            }}
                        />
                        <Input
                            label="Votre prénom"
                            state={form.errors.firstName ? 'error' : 'default'}
                            stateRelatedMessage={form.errors.firstName}
                            nativeInputProps={{
                                autoComplete: 'given-name',
                                required: true,
                                maxLength: MAX_LENGTH,
                                ...form.getInputProps('firstName'),
                            }}
                        />
                        <Input
                            label="Votre structure"
                            hintText="Collectivité, DDT(M), DEAL, organisme… Exemple : Marseille ou SAFER 34"
                            state={form.errors.organization ? 'error' : 'default'}
                            stateRelatedMessage={form.errors.organization}
                            nativeInputProps={{
                                autoComplete: 'organization',
                                required: true,
                                maxLength: MAX_LENGTH,
                                ...form.getInputProps('organization'),
                            }}
                        />
                        <Select
                            label="Votre administration"
                            state={form.errors.administrationType ? 'error' : 'default'}
                            stateRelatedMessage={form.errors.administrationType}
                            nativeSelectProps={{ required: true, ...form.getInputProps('administrationType') }}
                        >
                            <option value="" disabled hidden>
                                Sélectionnez une option
                            </option>
                            {ADMINISTRATION_TYPES.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </Select>
                        <Input
                            label="Votre adresse mail"
                            hintText="Format attendu : nom@domaine.fr"
                            state={form.errors.email ? 'error' : 'default'}
                            stateRelatedMessage={form.errors.email}
                            nativeInputProps={{
                                type: 'email',
                                autoComplete: 'email',
                                required: true,
                                maxLength: 320,
                                ...form.getInputProps('email'),
                            }}
                        />
                        <Checkbox
                            className={fr.cx('fr-mb-2w')}
                            state={form.errors.consent ? 'error' : 'default'}
                            stateRelatedMessage={form.errors.consent}
                            options={[
                                {
                                    label: 'J’accepte que mes données personnelles soient traitées afin de répondre à ma demande.',
                                    nativeInputProps: {
                                        required: true,
                                        ...form.getInputProps('consent', { type: 'checkbox' }),
                                    },
                                },
                            ]}
                        />
                        <Button type="submit" disabled={loading}>
                            Envoyer le formulaire
                        </Button>
                    </form>
                )}
            </div>
        </Layout>
    );
};

export default Component;
