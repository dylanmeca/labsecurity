---
title: Architecture
date: "2026-11-14"
---

# How Labsecurity works

Labsecurity brings tools for authorized security testing into one Python console. Each tool is a **plugin** and appears in the console as a **module**. The core reads commands, remembers settings and displays results. The plugin performs a specific task, such as identifying the Python interpreter running the console.

Two names are worth distinguishing as you open the repository. `labsecurity.py` starts the application. The `labsecurity_core/` package keeps the session alive and decides what to do with each command. The console can start even with an empty `plugins/` directory.

If this is your first visit, try the [walkthrough](#first-walkthrough) and open [the entry script](#the-entry-script) in your editor. If you already have a change in mind, jump to the [contributor map](#contributor-map).

## First walkthrough

With Python 3.10 or later and the project dependencies installed, run `python labsecurity.py` from the repository root. At the `labsecurity >` prompt, enter one line at a time.

```text
search diagnostics
use 0
show options
run
back
doctor
exit
```

This example uses the local `custom/developer/diagnostics` plugin. In the bundled set of plugins, it is the first result for this search.

| Command | What happens inside the console |
| --- | --- |
| `search diagnostics` | The registry searches module IDs and descriptions. The console saves the results in `last_search` and numbers the rows from zero. |
| `use 0` | `_use()` takes the first result, stores it in `selected` and prepares its settings. The prompt now includes the module ID. |
| `show options` | `_show()` asks `Output` for a table. You get headings with no rows because this plugin declares `"options": []`. |
| `run` | `_run()` checks the options and calls the executor. The plugin's `run(ctx)` displays the Python version, operating system and interpreter path. |
| `back` | The console sets `selected` to `None`. The session keeps the module's settings. |
| `doctor` | The console finds a global command from the same plugin. It calls `doctor(ctx, args)` and displays runtime information even though you left the module. |
| `exit` | The console sets `running` to `False`. The loop ends and prints a goodbye message. |

**Why does `doctor` still work after `back`?** The console stores the current selection separately from the registry of global commands. Open `plugins/custom/developer/diagnostics/manifest.json` alongside its `plugin.py`. The top-level `entrypoint` names the function for `run`. The `commands` list names the function for `doctor`.

This excerpt from the manifest shows the two paths with descriptive fields omitted.

```json
{
  "id": "custom/developer/diagnostics",
  "entrypoint": "plugin.py:run",
  "options": [],
  "commands": [
    {"name": "doctor", "entrypoint": "plugin.py:doctor"}
  ]
}
```

Both functions receive `ctx`, the context that lets the plugin read options and write messages. The `args` parameter holds the words typed after `doctor`. In this walkthrough it is an empty list.

## The entry script

The opening docstring in `labsecurity.py` explains that you select a plugin inside the console. That is why `main()` takes no command-line arguments. The rest of the file fits in this block.

```python
from pathlib import Path
from labsecurity_core.console import LabsecurityConsole


def main() -> None:
    app = LabsecurityConsole(root=Path(__file__).resolve().parent)
    app.cmdloop()


if __name__ == "__main__":
    main()
```

1. **The imports** make two classes available. Python's `Path` represents filesystem paths. `LabsecurityConsole` lives in `labsecurity_core/console.py`. The first import of the package also runs its `__init__.py`, which defines `__version__`.
2. **`def main() -> None`** defines the startup function. The `None` annotation tells callers that the function has no result to return. Python records the definition and continues reading the file.
3. **`if __name__ == "__main__"`** decides when to call `main()`. Running the file directly makes the condition true. A test can use `import labsecurity` to access `main` without opening an interactive session.
4. **`Path(__file__).resolve().parent`** starts with the script's location, resolves it to an absolute path and takes its containing directory. Even when you launch from a different working directory, the program looks for `plugins/` next to `labsecurity.py`.
5. **`LabsecurityConsole(root=...)`** builds an instance and assigns it to `app`. Its constructor prepares the registry, output, executor and initial state. By the time the constructor returns, the application knows which plugins are available.
6. **`app.cmdloop()`** starts reading commands. Control returns to `main()` when the session ends. To follow what happens when you press Enter, open `LabsecurityConsole.execute_line()` next.

## Inside the console

### Before the first command

`LabsecurityConsole.__init__()` accepts the project root and an optional `output` object. This lets tests point the same console at a temporary directory and capture its output in memory.

| Attribute | Purpose |
| --- | --- |
| `root` and `registry` | The project directory and the inventory that `Registry(root / "plugins")` builds from it. |
| `output` and `executor` | `Output` displays messages using Rich. `Executor` shares that output with the code it calls. |
| `selected` | The active `Plugin` object, or `None` when no module is active. |
| `settings` | A dictionary keyed by plugin ID. Each ID maps to a dictionary of option names and converted values. |
| `last_search` | The most recent results from `search` or `show modules`. This list gives meaning to the number in `use 0`. |
| `session_history` | Nonempty lines received by `execute_line()` in this session, including failed commands. The `history` command prints this list. |
| `running` and `session` | The flag that keeps the loop going and the interactive session created when `cmdloop()` starts. |

### When you press Enter

`cmdloop()` sets up a prompt_toolkit `PromptSession`, displays the banner and reports discovery errors. When you press Tab, `LabsecurityCompleter.get_completions()` suggests commands, module IDs or options based on the text and the current selection.

The prompt stores keyboard history in `~/.labsecurity/history`. If preparing file history raises `OSError`, the console falls back to in-memory history. Module settings live in memory for the duration of the session. Avoid typing secrets into the console.

On every pass through the loop, the prompt hands one line to `execute_line()`. It trims whitespace, skips empty lines, records the text and uses `shlex.split()` to respect quoted values. It lowercases the first word and checks for a built-in command before looking up a plugin extension.

| Commands | Handler or action |
| --- | --- |
| `search`, `use`, `info`, `show` | `Registry.search()`, `_use()`, `_info()` and `_show()` work with the inventory and the current selection. |
| `set`, `unset`, `run` | `_set()`, `_unset()` and `_run()` need an active module. They share the check in `_require_selected()`. |
| `plugins`, `plugin`, `reload` | `_plugins()` lists modules and errors. `_plugin()` manages files. `_reload()` refreshes the session. |
| `help`, `banner`, `clear`, `history` | Print the help text, redraw the banner, clear the screen or display session history. |

The aliases `?`, `cls`, `exploit` and `quit` map to `help`, `clear`, `run` and `exit`, respectively. Ctrl+C can cancel input or interrupt the current operation. End of input (EOF) closes the loop.

## Plugin discovery

A **manifest** is a `manifest.json` file that describes a plugin. An **entry point** such as `plugin.py:run` names a file and the function to call. This separation lets you list and configure modules without running their Python code.

1. Constructing a `Registry` calls `refresh()`, which visits manifests in sorted path order. A missing plugin directory leaves the inventory empty.
2. `_parse()` reads the JSON, validates the ID and builds the `Option`, `ExtensionCommand` and `Plugin` objects defined in `models.py`. The `id` field supplies the module name. Its first segment, `Plugin.kind`, groups modules in the banner. The manifest's directory tells the loader where to find the code.
3. `parse_entrypoint()` checks the format and verifies that the Python file exists in that directory. The executor checks later whether the function actually exists and is callable.
4. `modules` maps IDs to `Plugin` objects. In a second pass, the registry builds `commands`, which maps each global command to its plugin and `ExtensionCommand`. The `plugins` command displays problems collected in `errors`.

A duplicate ID excludes the second module. If two plugins declare the same global command, the registry keeps the first command and reports the conflict. Names reserved in `CORE_COMMANDS` also trigger a warning. In both command conflict cases, the module can still be selected with `use`.

`Registry.resolve()` accepts a full ID or a unique suffix such as `diagnostics`. Use the full ID if several modules match. The console's `_use()` handles numeric indices using its own result list.

## Options and values

To follow one value through the console, try this in a working copy where `auxiliary/custom/hello` does not yet exist. The first line creates the `plugins/auxiliary/custom/hello/` directory. The generated example only prints messages.

```text
plugin create hello
use auxiliary/custom/hello
set TARGET "Hello world"
show options
run
back
use auxiliary/custom/hello
show options
unset TARGET
run
```

Both tables show `Hello world`. The final run stops with `Required options missing: TARGET`. Follow the value through these four steps.

1. `_use()` calls `settings.setdefault(plugin.id, plugin.defaults())`. The first selection creates the module's settings. Later selections reuse them.
2. `shlex.split()` splits the input into `["set", "TARGET", "Hello world"]`. `_set()` uppercases the name, looks up the option and calls `Option.convert()` before saving. If conversion raises `PluginError`, the previous value stays in place.
3. `_run()` checks whether any required option is `None`. When the check passes, the plugin can read `"Hello world"` through `ctx.get("TARGET")`. Both `False` and `0` count as present values.
4. `_unset()` uses `value_or_default()` to restore the default. The template leaves `TARGET` without a default, so it returns to `None`. The last `run` stops before calling the executor.

Right after `set`, the `app.settings` dictionary contains this entry for the example module.

```python
app.settings["auxiliary/custom/hello"] == {"TARGET": "Hello world"}
```

`Option.from_dict()` validates the declaration and its default when the registry reads the manifest. `convert()` turns empty or whitespace-only input into `None`. For other inputs it uses these rules.

| Type | Result |
| --- | --- |
| `string` | Text with leading and trailing whitespace removed. |
| `integer`, `port` | An integer. A `port` must also fall between 1 and 65535 inclusive. |
| `boolean` | `true`, `yes`, `1` and `on` become `True`. `false`, `no`, `0` and `off` become `False`. |
| `url` | Text with an HTTP or HTTPS scheme and a nonempty network location. |
| `choice` | Text matching an item in `choices` exactly. |

## Execution

Both paths in the diagnostics walkthrough reach `Executor.execute()`, but they supply different inputs.

| Question | `run` | `doctor` |
| --- | --- | --- |
| What selects the function? | The selected module's `entrypoint`. | The entry for `doctor` in `registry.commands`. |
| Which options does it get? | The current settings after the required-option check. | The declaring plugin's defaults. This path skips `_run()`. |
| How is it called? | `run(ctx)` | `doctor(ctx, args)`, where `args` contains the remaining words. |
| What if it returns a value? | `_run()` displays the value if it differs from `None`. | The console discards the return value. Messages sent through `ctx` still appear. |

### How Python code loads

`Executor._load()` checks the entry point again. It derives a package name from the plugin directory's resolved path and registers the package in `sys.modules`, Python's cache of loaded modules. Two directories can each contain a file called `plugin.py` and use relative imports such as `from .helpers import helper`.

On first load, the executor reads, compiles and executes the file. It then looks up the requested function and checks that it is callable. Subsequent calls reuse the loaded module, so its global variables can survive between calls.

**Trust boundary.** Code outside functions also runs when the file loads. Plugins share the console's process and permissions. Review the code before running it and keep plugin actions inside functions.

### How a message reaches the terminal

`Executor.execute()` builds a fresh `PluginContext` for each call. `ctx.plugin_id` identifies the module. `ctx.options` holds a copy of its settings dictionary. Assigning a different value in that copy leaves the console's settings intact.

When `doctor` calls `ctx.success(...)`, `PluginContext` turns the message into text and calls `Output.success()`. In `ui.py`, `Output.line()` adds the green `[+]` prefix and Rich prints the message. `ctx.info()`, `ctx.warning()` and `ctx.error()` follow the same path. `ctx.print()` sends plain text to `Output.text()`.

`ctx.error()` only prints a message. If the function finishes normally, `_run()` still prints `Module finished`. If an exception such as `ValueError` reaches `execute_line()`, the console reports the error and prompts for another command.

## Files and reload

`_plugin()` interprets the command and delegates file operations to `generator.py`. After a successful operation it calls `_reload(quiet=True)`. If you edit files by hand, enter `reload` to apply your changes.

| Command | Function and effect on disk |
| --- | --- |
| `plugin create` | `create_plugin()` uses `_write_plugin()` to create `__init__.py`, `manifest.json` and `plugin.py`. The interactive session asks for details if you omit the name. |
| `plugin import` | `import_script()` parses the source with `ast` and looks for a top-level `run` function. It copies the original to `legacy_script.py` and writes an adapter. The adapter checks parameter compatibility at runtime. |
| `plugin install` | `install_plugin()` validates a local folder's manifest and copies the folder to the path given by its `id`. It rejects symbolic links inside the folder and existing destinations. |

### What survives reload

1. `Executor.forget()` removes each known plugin's private package and submodules from `sys.modules`. The next execution reads the entry file again.
2. The console remembers the active ID, calls `Registry.refresh()` and restores the selection if the ID still exists.
3. Each module starts with its new defaults. For each previous value other than `None` with the same module ID and option name, the console tries to convert it using the new definition. If conversion raises `PluginError`, the new default stays in place.
4. The console replaces `settings` and clears `last_search`. Search again before selecting a result by number.

For example, if a text option held `"3"` and its type changes to `integer`, the value becomes the integer `3`. A value of `"three"` falls back to the new default. Restart the console to pick up changes to the core itself.

## Contributor map

Paths start at the repository root. Source links open the `main` branch on GitHub.

| I want to change… | Start here |
| --- | --- |
| Startup or the project location | [`labsecurity.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity.py) and `LabsecurityConsole.__init__()` in [`labsecurity_core/console.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/console.py). |
| A built-in command | In [`console.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/console.py), check `execute_line()`, `HELP` and `LabsecurityCompleter`. Reserve the name in `registry.py` using `CORE_COMMANDS`. |
| Search or discovery errors | [`labsecurity_core/registry.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/registry.py). Check `search()`, `resolve()`, `refresh()` and `_parse()`. |
| An option type | [`labsecurity_core/models.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/models.py). Update both `Option.from_dict()` and `Option.convert()`. Test defaults and reload. |
| Code loading or the context passed to a plugin | [`labsecurity_core/executor.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/executor.py) and `PluginContext` in `models.py`. Check both execution paths. |
| The template for new plugins | [`labsecurity_core/generator.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/generator.py). Template changes apply only to folders generated afterwards. |
| The banner, messages or tables | [`labsecurity_core/ui.py`](https://github.com/dylanmeca/labsecurity/blob/main/labsecurity_core/ui.py). The interactive prompt text and its colors live in `console.py`. |
| One plugin | Its `manifest.json` declares the interface and its `plugin.py` implements the behavior. See the [Plugin API](https://github.com/dylanmeca/labsecurity/blob/main/docs/_pages/PLUGIN_API.md). |
| Documentation or dependencies | `docs/_pages/` holds the guides. `pyproject.toml` declares the package and its dependencies. `requirements.txt` supports the installation steps in the README. |

### Your first test

In [`tests/test_core.py`](https://github.com/dylanmeca/labsecurity/blob/main/tests/test_core.py), `app_for()` connects the output to a text buffer. You can call `execute_line()` directly without opening a terminal. This example checks that `back` clears the selection and keeps the value. The variable `before` marks the start of the last command’s output so an earlier message cannot make the test pass. Add it alongside the other tests in that file, which already imports `create_plugin`.

```python
def test_back_keeps_settings(tmp_path):
    create_plugin(tmp_path / "plugins", "hello")
    app, stream = app_for(tmp_path)
    module_id = "auxiliary/custom/hello"

    app.execute_line(f"use {module_id}")
    app.execute_line('set TARGET "Hello world"')
    app.execute_line("back")
    assert app.selected is None

    app.execute_line(f"use {module_id}")
    assert app.settings[module_id]["TARGET"] == "Hello world"
    before = stream.tell()
    app.execute_line("show options")
    assert "Hello world" in stream.getvalue()[before:]
```

From the repository root, install the development dependencies in your virtual environment and run the tests.

```bash
python -m pip install -e ".[dev]"
python -m pytest -q tests/test_core.py
```

If you add a bundled plugin, review `test_original_scripts_migrated_as_plugins`, which checks the exact module count. If you change the plugin contract, update `PLUGIN_API.md` as well. Include the shortest command sequence that demonstrates your change and the expected result in your pull request.
