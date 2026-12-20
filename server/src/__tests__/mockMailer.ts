// Loaded before every test file: emails are recorded instead of printed.
// Tests read the code from `vi.mocked(mailer.send).mock.calls`.
import { vi } from 'vitest'
import { mailer } from '../mailer'

vi.spyOn(mailer, 'send').mockResolvedValue()
