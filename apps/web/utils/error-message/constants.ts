import { ACCESS_ERRORS, MAX_ACCESS_PER_CLIENT } from "@thera/contracts/access";
import { AUTH_ERRORS } from "@thera/contracts/auth";
import { CLIENT_ERRORS, MAX_NAME_LENGTH } from "@thera/contracts/clients";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { FILE_ERRORS, MAX_FILE_BYTES } from "@thera/contracts/files";
import { GITHUB_ERRORS } from "@thera/contracts/github";
import {
  LEAD_ERRORS,
  MAX_LEAD_NAME_LENGTH,
  MAX_LEAD_TEXT_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_SOURCES,
} from "@thera/contracts/leads";
import { PAGE_ERRORS } from "@thera/contracts/pages";
import { PORTAL_ERRORS } from "@thera/contracts/portal";
import {
  MAX_COMMENT_LENGTH,
  MAX_LABEL_LENGTH,
  MAX_LABELS,
  MAX_TASK_TITLE_LENGTH,
  TASK_ERRORS,
} from "@thera/contracts/tasks";

/** Readable text for each error key the API (or a contract schema) returns. */
export const ERROR_MESSAGES: Record<string, string> = {
  [COMMON_ERRORS.invalidInput]: "Some of the values are not valid.",
  [COMMON_ERRORS.tooManyRequests]:
    "Too many requests. Wait a moment and try again.",
  [COMMON_ERRORS.internal]: "Something went wrong. Try again.",
  [AUTH_ERRORS.unauthorized]: "Your session expired. Sign in again.",
  [AUTH_ERRORS.forbidden]: "This account can't access the dashboard.",
  [CLIENT_ERRORS.idInvalid]: "That client doesn't exist.",
  [CLIENT_ERRORS.nameInvalid]: `Enter a name of up to ${MAX_NAME_LENGTH} characters.`,
  [CLIENT_ERRORS.slugInvalid]:
    "Use lowercase letters and numbers, joined by single hyphens.",
  [CLIENT_ERRORS.contactEmailInvalid]: "Enter a valid email address.",
  [CLIENT_ERRORS.statusInvalid]: "Pick a status.",
  [CLIENT_ERRORS.slugTaken]: "That URL is already used by another client.",
  [CLIENT_ERRORS.slugReserved]: "That URL is reserved. Pick another one.",
  [CLIENT_ERRORS.notFound]: "That client doesn't exist.",
  [PAGE_ERRORS.idInvalid]: "That page doesn't exist.",
  [PAGE_ERRORS.titleInvalid]: "Enter a page title.",
  [PAGE_ERRORS.notFound]: "That page doesn't exist.",
  [PAGE_ERRORS.parentNotFound]: "The parent page doesn't exist.",
  [PAGE_ERRORS.notShareable]: "This kind of page can't be shared.",
  [PAGE_ERRORS.contentInvalid]: "The text is too large or can't be saved.",
  [TASK_ERRORS.idInvalid]: "That task doesn't exist.",
  [TASK_ERRORS.titleInvalid]: `Enter a title of up to ${MAX_TASK_TITLE_LENGTH} characters.`,
  [TASK_ERRORS.statusInvalid]: "Pick a column.",
  [TASK_ERRORS.priorityInvalid]: "Pick a priority.",
  [TASK_ERRORS.dueDateInvalid]: "Pick a valid due date.",
  [TASK_ERRORS.labelsInvalid]: `Use up to ${MAX_LABELS} tags of up to ${MAX_LABEL_LENGTH} characters.`,
  [TASK_ERRORS.positionInvalid]: "That position isn't valid.",
  [TASK_ERRORS.notFound]: "That task doesn't exist. It may have been deleted.",
  [TASK_ERRORS.commentInvalid]: `Write a comment of up to ${MAX_COMMENT_LENGTH.toLocaleString("en-US")} characters.`,
  [TASK_ERRORS.commentNotFound]:
    "That comment doesn't exist. It may have been deleted.",
  [LEAD_ERRORS.idInvalid]: "That lead doesn't exist.",
  [LEAD_ERRORS.nameInvalid]: `Enter a name of up to ${MAX_LEAD_NAME_LENGTH} characters.`,
  [LEAD_ERRORS.handleInvalid]: "Enter a valid Instagram handle.",
  [LEAD_ERRORS.textInvalid]: `Use text of up to ${MAX_LEAD_TEXT_LENGTH.toLocaleString("en-US")} characters.`,
  [LEAD_ERRORS.incomeInvalid]: "That income estimate isn't valid.",
  [LEAD_ERRORS.sourcesInvalid]: `Use up to ${MAX_SOURCES} sources with an http or https link.`,
  [LEAD_ERRORS.statusInvalid]: "Pick a status.",
  [LEAD_ERRORS.notesInvalid]: `Write notes of up to ${MAX_NOTES_LENGTH.toLocaleString("en-US")} characters.`,
  [LEAD_ERRORS.notFound]: "That lead doesn't exist. It may have been removed.",
  [LEAD_ERRORS.alreadyConverted]: "That lead already has a client workspace.",
  [ACCESS_ERRORS.idInvalid]: "That access entry doesn't exist.",
  [ACCESS_ERRORS.emailInvalid]: "Enter a valid email address.",
  [ACCESS_ERRORS.emailTaken]: "That email already has access.",
  [ACCESS_ERRORS.emailReserved]:
    "That email can't be a client. Use the address your client signs in with.",
  [ACCESS_ERRORS.limitReached]: `Up to ${MAX_ACCESS_PER_CLIENT} emails can have access. Remove one first.`,
  [ACCESS_ERRORS.notFound]:
    "That access entry doesn't exist. It may have been removed.",
  [PORTAL_ERRORS.slugInvalid]: "That portal link isn't valid.",
  [PORTAL_ERRORS.idInvalid]: "That page doesn't exist.",
  [PORTAL_ERRORS.notFound]: "That page isn't available.",
  [FILE_ERRORS.notFound]: "That file doesn't exist.",
  [FILE_ERRORS.fileMissing]: "Pick a file to upload.",
  [FILE_ERRORS.typeNotAllowed]:
    "That file type isn't allowed. Use a PDF, image, video or font.",
  [FILE_ERRORS.tooLarge]: `Files can be up to ${MAX_FILE_BYTES / 1024 / 1024} MB.`,
  [FILE_ERRORS.uploadsDisabled]: "File uploads aren't set up on this server.",
  [FILE_ERRORS.uploadFailed]: "The file couldn't be uploaded. Try again.",
  [GITHUB_ERRORS.idInvalid]: "That repository link doesn't exist.",
  [GITHUB_ERRORS.ownerInvalid]: "That isn't a valid GitHub owner.",
  [GITHUB_ERRORS.nameInvalid]: "That isn't a valid repository name.",
  [GITHUB_ERRORS.repoMissing]: "Pick a repository to link.",
  [GITHUB_ERRORS.notConfigured]:
    "GitHub isn't set up on this server yet. Create the GitHub App and set its id and private key.",
  [GITHUB_ERRORS.alreadyLinked]:
    "That repository is already linked to this client.",
  [GITHUB_ERRORS.repoNotFound]:
    "The GitHub App can't see that repository. Install the App on its account or organization first.",
  [GITHUB_ERRORS.notFound]:
    "That repository link doesn't exist. It may have been removed.",
  [GITHUB_ERRORS.requestFailed]:
    "GitHub didn't answer as expected. Try again in a moment.",
  [GITHUB_ERRORS.repoUnavailable]:
    "GitHub can't show this repository. It may have been deleted, or the App was uninstalled from it.",
  [GITHUB_ERRORS.rateLimited]:
    "GitHub's rate limit was reached. Try again later.",
};
