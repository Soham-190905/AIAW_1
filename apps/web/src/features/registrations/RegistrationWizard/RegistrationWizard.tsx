import {
  personalRegistrationSchema,
  professionalRegistrationSchema,
  registrationSchema,
  type EventDetailsDto,
  type RegistrationInput,
  type UserDto,
} from '@event-portal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Card,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { z } from 'zod';
import { queryKeys } from '../../../shared/api';
import { PageHeader } from '../../../shared/components';
import { CATEGORY_LABELS, eventDates, seatsLeft } from '../../events/eventText';
import { errorMessage } from '../../auth/errorMessage';
import { createRegistration } from '../registrationsApi';

const STEPS = ['Personal', 'Professional', 'Review'] as const;
const STEP_SCHEMAS = [personalRegistrationSchema, professionalRegistrationSchema] as const;

const registrationWizardValuesSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  organization: z.string(),
  designation: z.string(),
  consentAccepted: z.boolean(),
});

type RegistrationWizardValues = z.infer<typeof registrationWizardValuesSchema>;

function registrationStepSchema(step: number) {
  return registrationWizardValuesSchema.superRefine((values, context) => {
    const result =
      step === STEPS.length - 1
        ? registrationSchema.safeParse({
            fullName: values.fullName,
            phone: values.phone,
            organization: values.organization,
            designation: values.designation,
            consentAccepted: values.consentAccepted,
          })
        : STEP_SCHEMAS[step]?.safeParse(values);
    if (!result) return;
    if (!result.success) {
      for (const issue of result.error.issues) {
        context.addIssue({ code: 'custom', path: issue.path, message: issue.message });
      }
    }
  });
}

export function RegistrationWizard({
  user,
  event,
  onRegistered,
}: {
  user: UserDto;
  event: EventDetailsDto;
  onRegistered: () => void;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(activeStep);
  const submissionInProgress = useRef(false);
  const queryClient = useQueryClient();
  useEffect(() => {
    if (previousStep.current !== activeStep) {
      previousStep.current = activeStep;
      stepHeadingRef.current?.focus();
    }
  }, [activeStep]);

  const {
    register,
    control,
    getValues,
    handleSubmit,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationWizardValues>({
    resolver: zodResolver(registrationStepSchema(activeStep)),
    mode: 'onTouched',
    defaultValues: {
      fullName: user.name,
      email: user.email,
      phone: '',
      organization: '',
      designation: '',
      consentAccepted: false,
    },
  });

  const registrationMutation = useMutation({
    mutationFn: (input: RegistrationInput) => createRegistration(event.id, input),
    onSuccess: () => {
      onRegistered();
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(event.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.lists() });
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (activeStep < STEPS.length - 1) {
      setActiveStep((step) => step + 1);
      return;
    }
    if (
      submissionInProgress.current ||
      registrationMutation.isPending ||
      registrationMutation.isSuccess
    ) {
      return;
    }

    submissionInProgress.current = true;
    clearErrors('root');
    try {
      await registrationMutation.mutateAsync(
        registrationSchema.parse({
          fullName: values.fullName,
          phone: values.phone,
          organization: values.organization,
          designation: values.designation,
          consentAccepted: values.consentAccepted,
        }),
      );
    } catch (error) {
      setError('root', { type: 'server', message: errorMessage(error) });
    } finally {
      submissionInProgress.current = false;
    }
  });

  const personal = {
    fullName: getValues('fullName'),
    email: getValues('email'),
    phone: getValues('phone'),
  };
  const professional = {
    organization: getValues('organization'),
    designation: getValues('designation'),
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Event registration"
        description="Complete each step to review your registration information."
      />
      <Box
        sx={{
          display: 'grid',
          gap: 3,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.7fr) minmax(0, 1fr)' },
        }}
      >
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, order: { xs: 0, md: 0 } }}>
          {registrationMutation.isSuccess ? (
            <Stack spacing={2}>
              <Alert severity="success" role="status">
                <Typography component="h2" variant="h3">
                  You're registered!
                </Typography>
                <Typography>Your seat is reserved for {event.name}.</Typography>
              </Alert>
              <Button
                component={RouterLink}
                to={`/events/${event.id}`}
                variant="outlined"
                sx={{ alignSelf: 'flex-start' }}
              >
                View event details
              </Button>
            </Stack>
          ) : (
            <>
              <Stepper
                activeStep={activeStep}
                orientation="horizontal"
                alternativeLabel
                aria-label="Registration steps"
                sx={{ mb: 4 }}
              >
                {STEPS.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              <Box component="form" noValidate onSubmit={onSubmit}>
                <Stack spacing={2.5}>
                  {errors.root && <Alert severity="error">{errors.root.message}</Alert>}
                  {activeStep === 0 && (
                    <Stack spacing={2}>
                      <Typography component="h2" variant="h2" ref={stepHeadingRef} tabIndex={-1}>
                        Personal details
                      </Typography>
                      <TextField
                        label="Full name"
                        autoComplete="name"
                        required
                        {...register('fullName')}
                        error={!!errors.fullName}
                        helperText={errors.fullName?.message}
                      />
                      <TextField
                        label="Email"
                        type="email"
                        autoComplete="email"
                        required
                        {...register('email')}
                        slotProps={{ htmlInput: { readOnly: true } }}
                        error={!!errors.email}
                        helperText={errors.email?.message}
                      />
                      <TextField
                        label="Phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        {...register('phone')}
                        error={!!errors.phone}
                        helperText={errors.phone?.message}
                      />
                    </Stack>
                  )}

                  {activeStep === 1 && (
                    <Stack spacing={2}>
                      <Typography component="h2" variant="h2" ref={stepHeadingRef} tabIndex={-1}>
                        Professional details
                      </Typography>
                      <TextField
                        label="Organization"
                        autoComplete="organization"
                        required
                        {...register('organization')}
                        error={!!errors.organization}
                        helperText={errors.organization?.message}
                      />
                      <TextField
                        label="Designation"
                        autoComplete="organization-title"
                        required
                        {...register('designation')}
                        error={!!errors.designation}
                        helperText={errors.designation?.message}
                      />
                    </Stack>
                  )}

                  {activeStep === 2 && (
                    <Stack spacing={2}>
                      <Typography component="h2" variant="h2" ref={stepHeadingRef} tabIndex={-1}>
                        Review your information
                      </Typography>
                      <Box
                        component="dl"
                        sx={{
                          m: 0,
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', sm: 'max-content 1fr' },
                          columnGap: 2,
                          '& dt': { color: 'text.secondary' },
                          '& dd': { m: 0, overflowWrap: 'anywhere' },
                        }}
                      >
                        <ReviewField label="Full name" value={personal.fullName} />
                        <ReviewField label="Email" value={personal.email} />
                        <ReviewField label="Phone" value={personal.phone} />
                        <ReviewField label="Organization" value={professional.organization} />
                        <ReviewField label="Designation" value={professional.designation} />
                      </Box>
                      <Controller
                        name="consentAccepted"
                        control={control}
                        render={({ field, fieldState }) => (
                          <FormControl error={!!fieldState.error}>
                            <FormControlLabel
                              required
                              control={
                                <Checkbox
                                  checked={field.value}
                                  onChange={(event) => field.onChange(event.target.checked)}
                                />
                              }
                              label="I consent to this registration."
                            />
                            {fieldState.error && (
                              <FormHelperText>{fieldState.error.message}</FormHelperText>
                            )}
                          </FormControl>
                        )}
                      />
                    </Stack>
                  )}

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Button
                      type="button"
                      variant="outlined"
                      disabled={activeStep === 0 || isSubmitting || registrationMutation.isPending}
                      onClick={() => setActiveStep((step) => Math.max(0, step - 1))}
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={isSubmitting || registrationMutation.isPending}
                    >
                      {activeStep < STEPS.length - 1
                        ? 'Next'
                        : isSubmitting || registrationMutation.isPending
                          ? 'Submitting…'
                          : 'Confirm registration'}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </>
          )}
        </Paper>
        <Card
          component="aside"
          variant="outlined"
          aria-label="Event summary"
          sx={{
            p: { xs: 2, sm: 3 },
            display: 'grid',
            gap: 1.5,
            order: { xs: -1, md: 1 },
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {eventDates(event)}
          </Typography>
          <Typography component="h2" variant="h2">
            {event.name}
          </Typography>
          <Typography>{event.venue}</Typography>
          <Typography color="text.secondary">{CATEGORY_LABELS[event.category]}</Typography>
          <Typography>{seatsLeft(event)}</Typography>
        </Card>
      </Box>
    </Stack>
  );
}

function ReviewField({ label, value }: { label: string; value: string }) {
  return (
    <>
      <Typography component="dt" variant="body2">
        {label}
      </Typography>
      <Typography component="dd">{value}</Typography>
    </>
  );
}
