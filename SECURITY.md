# Security

Report a suspected vulnerability through [GitHub private vulnerability reporting](https://github.com/itsfinidi/opencode-headway/security/advisories/new).
Do not post exploit details, credentials or the text of conversations in public issues.
If the form is unavailable, ask the maintainer to enable private reporting in
Discussions without disclosing details.

Include the Headway and OpenCode versions, operating system, impact and a
minimal reproduction with a sample session. The latest version in this
repository is the supported one. Fixes are distributed through GitHub.

## Privacy boundary

Headway has a part in the OpenCode server and one in each app. The server part
reads the messages of the open session and of its subagents, works out the
progress and gives the apps a summary: the texts of the tasks, the action going
on, what waits for an answer, times and, for each finished task, how many files
changed and how its checks went. It also reads a session that is about to be
compacted. While OpenCode runs it keeps in memory, for up to 50 sessions, the plans,
the names of the changed files and the results of the checks. The names of those
files are not sent to the apps, and what the commands wrote is not kept. OpenCode Desktop is asked for one capability, `server-rpc`, to call it.

It makes no other network request, stores nothing on disk and logs no text of a
task or a message. It never sends a message, answers a permission or a question,
or edits a session. Unless `guide` is `false`, it adds a short fixed instruction
to the main conversation and, when OpenCode has its task list turned off, a tool
that takes the list and changes nothing else.

A command is shown by its name only, such as `npm test` or `curl`, and an address by
its site, because the rest may carry a key. What the agent searches for, file names
and the texts of tasks and questions are shown as they are, cut short.

The texts of the tasks come from the model. They are only ever shown as text, on
one line, without characters that can't be seen; a list is read up to 200 tasks. A
plan that makes Headway run markup or a command, a write to a session, or a
request to any other host is worth reporting privately.
