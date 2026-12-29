import {
  personalRegistrationSchema,
  professionalRegistrationSchema,
  reviewRegistrationSchema,
  type UserDto,
} from '@event-portal/shared';
import {
  Box,
  Button,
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
import { useState, type FormEvent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { PageHeader } from '../../../shared/components';

const STEPS = ['Personal', 'Professional', 'Review'] as const;
const STEP_SCHEMAS = [
  personalRegistrationSchema,
  professionalRegistrationSchema,
  reviewRegistrationSchema,
] as const;

type RegistrationWizardValues = {
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  designation: string;
  consentAccepted: boolean;
};

type RegistrationField = keyof RegistrationWizardValues;

const STEP_FIELDS: readonly (readonly RegistrationField[])[] = [
  ['fullName', 'email', 'phone'],
  ['organization', 'designation'],
  ['consentAccepted'],
];

export function RegistrationWizard({ user }: { user: UserDto }) {
  const [activeStep, setActiveStep] = useState(0);
  const {
    register,
    control,
    getValues,
    setError,
    clearErrors,
    setFocus,
    formState: { errors },
  } = useForm<RegistrationWizardValues>({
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

  const handleNext = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const schema = STEP_SCHEMAS[activeStep];
    const fields = STEP_FIELDS[activeStep];
    if (!schema || !fields || activeStep >= STEPS.length - 1) return;

    clearErrors([...fields]);
    const result = schema.safeParse(getValues());
    if (!result.success) {
      let firstInvalidField: RegistrationField | undefined;
      for (const issue of result.error.issues) {
        const field = fields.find((name) => name === issue.path[0]);
        if (field) {
          firstInvalidField ??= field;
          setError(field, { type: 'validate', message: issue.message });
        }
      }
      if (firstInvalidField) setFocus(firstInvalidField);
      return;
    }

    setActiveStep((step) => step + 1);
  };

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
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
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

        <Box component="form" noValidate onSubmit={handleNext}>
          <Stack spacing={2.5}>
            {activeStep === 0 && (
              <Stack spacing={2}>
                <Typography component="h2" variant="h2">
                  Personal details
                </Typography>
                <TextField
                  label="Full name"
                  autoComplete="name"
                  required
                  {...register('fullName', {
                    onChange: () => clearErrors('fullName'),
                  })}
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
                  {...register('phone', {
                    onChange: () => clearErrors('phone'),
                  })}
                  error={!!errors.phone}
                  helperText={errors.phone?.message}
                />
              </Stack>
            )}

            {activeStep === 1 && (
              <Stack spacing={2}>
                <Typography component="h2" variant="h2">
                  Professional details
                </Typography>
                <TextField
                  label="Organization"
                  autoComplete="organization"
                  required
                  {...register('organization', {
                    onChange: () => clearErrors('organization'),
                  })}
                  error={!!errors.organization}
                  helperText={errors.organization?.message}
                />
                <TextField
                  label="Designation"
                  autoComplete="organization-title"
                  required
                  {...register('designation', {
                    onChange: () => clearErrors('designation'),
                  })}
                  error={!!errors.designation}
                  helperText={errors.designation?.message}
                />
              </Stack>
            )}

            {activeStep === 2 && (
              <Stack spacing={2}>
                <Typography component="h2" variant="h2">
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
                            onChange={(event) => {
                              const consentAccepted = event.target.checked;
                              field.onChange(consentAccepted);
                              const result = reviewRegistrationSchema.safeParse({
                                consentAccepted,
                              });
                              if (result.success) clearErrors('consentAccepted');
                              else {
                                setError('consentAccepted', {
                                  type: 'validate',
                                  message: result.error.issues[0]?.message ?? 'Consent is required',
                                });
                              }
                            }}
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
                disabled={activeStep === 0}
                onClick={() => setActiveStep((step) => Math.max(0, step - 1))}
              >
                Back
              </Button>
              {activeStep < STEPS.length - 1 && (
                <Button type="submit" variant="contained">
                  Next
                </Button>
              )}
            </Box>
          </Stack>
        </Box>
      </Paper>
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
