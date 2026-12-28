# Acceptance Checklist (MVP)

The acceptance criteria from the assignment, numbered so that tasks and tests can refer to them. Tick a line only after checking it in the running application. The person who built a feature doesn't check it; their backup does.

## FR-01 Dashboard (checked by M2)

- [ ] **01.1** Numbers come from real data, not fixed values
- [ ] **01.2** Numbers and chart change after an event or registration changes
- [ ] **01.3** Upcoming events are in date order
- [ ] **01.4** Loading, error and empty states work

## FR-02 Event listing (checked by M4)

- [ ] **02.1** Search ignores upper and lower case and waits until typing stops
- [ ] **02.2** Several filters work together
- [ ] **02.3** Sorting works in both directions
- [ ] **02.4** Pagination works together with search and filters
- [ ] **02.5** Filters can be cleared
- [ ] **02.6** An empty state appears when nothing matches
- [ ] **02.7** An event opens its details page

## FR-03 Event management (checked by M3)

- [ ] **03.1** Mandatory fields are validated
- [ ] **03.2** The end can't be before the start
- [ ] **03.3** Capacity must be a positive whole number
- [ ] **03.4** Capacity can't go below the active registrations
- [ ] **03.5** The edit form shows the existing data
- [ ] **03.6** Cancel and delete ask for confirmation
- [ ] **03.7** Events with active registrations can be cancelled but not deleted
- [ ] **03.8** Changes are still there after a refresh
- [ ] **03.9** Success and error messages appear

## FR-04 Registration (checked by M5)

- [ ] **04.1** Each step is validated before the next one opens
- [ ] **04.2** Data is kept when moving between steps
- [ ] **04.3** Email and phone formats are validated
- [ ] **04.4** Registering twice for the same event is refused
- [ ] **04.5** Completed, cancelled and full events refuse registrations
- [ ] **04.6** Seats left are updated after registering
- [ ] **04.7** Clicking Submit several times sends only one request
- [ ] **04.8** A confirmation appears after registering
- [ ] **04.9** A review screen appears before submitting

## FR-05 Registration management (checked by M1)

- [ ] **05.1** Only participants of the selected event are listed
- [ ] **05.2** Search, sorting and pagination work
- [ ] **05.3** Cancelling asks for confirmation
- [ ] **05.4** Cancelling frees the seat
- [ ] **05.5** Active and cancelled registrations are easy to tell apart
- [ ] **05.6** The CSV contains correct participant data

## FR-06 Roles and login (checked by M2)

- [ ] **06.1** Organizers can manage events and registrations
- [ ] **06.2** Participants can browse and register
- [ ] **06.3** Participants can't open organizer screens, even by direct URL
- [ ] **06.4** Without a login, protected pages lead to the login page
- [ ] **06.5** The session is kept after a refresh
- [ ] **06.6** Logout ends the session

## Technical checks (all)

- [ ] **07.1** Screens work on desktop, tablet and mobile widths
- [ ] **07.2** Forms and dialogs can be used with the keyboard only
- [ ] **07.3** An unexpected error shows a fallback page, not a blank screen
- [ ] **07.4** A failed API request shows a clear message
- [ ] **07.5** Lint, type check, tests and build pass in CI

## Deliverables

- [ ] Integrated application that runs from a fresh clone
- [ ] Repository link with the contribution history
- [ ] README: setup, architecture overview, technology choices, how to run
- [ ] User guide
- [ ] Demo recording, at most 15 minutes, with every member presenting
- [ ] Test results and CI status
- [ ] Summary of individual contributions
- [ ] Known limitations and pending items
