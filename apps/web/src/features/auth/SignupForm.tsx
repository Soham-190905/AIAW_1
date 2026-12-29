import { Role, signupSchema, type SignupInput } from '@event-portal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Button,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  TextField,
} from '@mui/material';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { ApiError } from '../../shared/api';
import { errorMessage } from './errorMessage';
import { useAuth } from './useAuth';

const validate = zodResolver(signupSchema);
const orUndefined = (text: string | undefined) => text?.trim() || undefined;

/** An empty optional field counts as not filled in. */
const resolver: Resolver<SignupInput> = (values, context, options) =>
  validate(
    {
      ...values,
      phone: orUndefined(values.phone),
      organization: orUndefined(values.organization),
      designation: orUndefined(values.designation),
    },
    context,
    options,
  );

export function SignupForm() {
  const { signup } = useAuth();
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver,
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: Role.PARTICIPANT,
      phone: '',
      organization: '',
      designation: '',
    },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      await signup(input);
    } catch (error) {
      const isEmailUsed = error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS';
      setError(
        isEmailUsed ? 'email' : 'root',
        { message: errorMessage(error) },
        { shouldFocus: isEmailUsed },
      );
    }
  });

  const field = (name: Exclude<keyof SignupInput, 'role'>, hint?: string) => ({
    ...register(name),
    error: !!errors[name],
    helperText: errors[name]?.message ?? hint,
  });

  return (
    <Stack component="form" noValidate onSubmit={onSubmit} spacing={2}>
      {errors.root && <Alert severity="error">{errors.root.message}</Alert>}
      <Controller
        name="role"
        control={control}
        render={({ field: roleField }) => (
          <FormControl>
            <FormLabel id="role-label">I want to</FormLabel>
            <RadioGroup aria-labelledby="role-label" {...roleField}>
              <FormControlLabel
                value={Role.PARTICIPANT}
                control={<Radio />}
                label="Register for events (participant)"
              />
              <FormControlLabel
                value={Role.ORGANIZER}
                control={<Radio />}
                label="Create events (organizer)"
              />
            </RadioGroup>
          </FormControl>
        )}
      />
      <TextField label="Name" autoComplete="name" required {...field('name')} />
      <TextField label="Email" type="email" autoComplete="email" required {...field('email')} />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        {...field('password', 'At least 8 characters, with a letter and a digit')}
      />
      <TextField label="Phone (optional)" type="tel" autoComplete="tel" {...field('phone')} />
      <TextField
        label="Organization (optional)"
        autoComplete="organization"
        {...field('organization')}
      />
      <TextField
        label="Designation (optional)"
        autoComplete="organization-title"
        {...field('designation')}
      />
      <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
        {isSubmitting ? 'Creating account…' : 'Create account'}
      </Button>
    </Stack>
  );
}
