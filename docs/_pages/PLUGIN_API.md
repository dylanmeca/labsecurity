---
title: Plugin API
date: "2026-11-14"
---

# Build your first Labsecurity plugin

You will build `greeter`, a plugin that greets someone by name. First you will print `Hello, Ada Lovelace!`. Then you will add a language setting, repeat the greeting and create a command that works anywhere in the console.

A **plugin** is a folder containing a description and Python code. Labsecurity reads input, converts values and displays messages. Its **API** is the set of functions and data it gives you to do your part. You will edit two files. The example works entirely with local text.

| If you want to… | Start with… |
| --- | --- |
| Build a plugin from scratch | [Create the folder](#create-the-folder) and [your first greeting](#your-first-greeting). |
| Copy the finished version | [The complete plugin](#the-complete-plugin). Replace both files. |
| Look up a rule | [Options](#options) or [the context](#the-context). |
| Use a folder or script you already have | [Other ways to start](#other-ways-to-start). |
| Understand an error | [Tests and troubleshooting](#tests-and-troubleshooting). |

## Create the folder

### Start Labsecurity

You need Python 3.10 or later, a copy of the project and a text editor. Open a terminal in the folder containing `labsecurity.py`. You can skip the first line if you have installed the dependencies.

```bash
python -m pip install -r requirements.txt
python labsecurity.py
```

When you see `labsecurity >`, you are inside Labsecurity. Type commands like `use` and `run` there, leaving out the `labsecurity >` prompt. Save the JSON and Python blocks in files with your editor.

### Choose one way to create the folder

**From the console.** Enter this command once.

```text
plugin create greeter
```

Labsecurity creates `plugins/auxiliary/custom/greeter/` and refreshes the inventory. The argument order is `plugin create name kind category`. That makes `plugin create greeter auxiliary custom` equivalent to the shorter command. Entering `plugin create` on its own starts a wizard that also asks for the author and description.

**By hand.** Create the same folder with your editor. Add the files in the table and leave `__init__.py` empty. If you generated the folder from the console, simply open it.

| File | Purpose |
| --- | --- |
| `manifest.json` | Describes the plugin. Labsecurity reads it to learn how to find the plugin, which values to accept and which function to call. |
| `plugin.py` | Holds the functions that run when someone uses the plugin. |
| `__init__.py` | The conventional marker for a Python package. The generator includes it. The registry can discover the plugin without it. |

The generated template includes an option called `TARGET`. You will replace it with `NAME` in the next step. Save **both files** in UTF-8 before returning to the console.

## Your first greeting

### 1. Describe the plugin in manifest.json

Replace the contents of `manifest.json` with this block. Curly braces group the fields of an object. The square brackets around `options` hold a list with one item. JSON uses straight double quotes and lowercase `true` and `false` for boolean values.

```json
{
  "id": "auxiliary/custom/greeter",
  "entrypoint": "plugin.py:run",
  "options": [
    {
      "name": "NAME",
      "type": "string",
      "required": true,
      "description": "Person to greet"
    }
  ]
}
```

- `id` is the name you will type after `use`. Here it matches the path below `plugins/`.
- `entrypoint` tells Labsecurity where to start. The file `plugin.py` goes to the left of the colon and the function `run` goes to the right.
- `name` identifies the input. `type` says we expect text. `required` tells Labsecurity to check for a name before calling the function. `description` explains the field in `show options`.

### 2. Write the behavior in plugin.py

Replace the contents of `plugin.py` with these three lines. Keep the four spaces at the start of the last two lines.

```python
def run(ctx):
    name = ctx.get("NAME")
    ctx.success(f"Hello, {name}!")
```

| Line | What it does |
| --- | --- |
| `def run(ctx):` | Defines the function named by `plugin.py:run`. The console calls it and supplies `ctx`, an object for reading values and printing messages. |
| `name = ctx.get("NAME")` | Reads the option called `NAME` into a local variable called `name`. After `set NAME "Ada Lovelace"`, that variable holds the text `Ada Lovelace`. |
| `ctx.success(f"Hello, {name}!")` | The `f` lets Python insert the value of `name` inside the braces. `ctx.success` displays the result with a green `[+]` prefix. |

Save the file without adding a call to `run()` at the bottom. Labsecurity builds `ctx` when it is time to call your function.

### 3. Try the plugin

Enter these lines inside Labsecurity. The first run lets you see what happens when the name is missing.

```text
reload
search greeter
use auxiliary/custom/greeter
show options
run
set NAME "Ada Lovelace"
run
```

`reload` reads the manifests again. `search` finds the plugin and `use` selects it. `show options` should list `NAME` as required. If you still see `TARGET`, check the files you saved and repeat `reload`.

The first `run` prints `[-] Required options missing: NAME`. That is expected. After `set`, the second run should produce these lines.

```text
[*] Executing auxiliary/custom/greeter...
[+] Hello, Ada Lovelace!
[+] Module finished
```

The console prints the first and last lines. Your function produces the greeting in the middle. Try changing `Hello` to `Hola` in the file, saving it, entering `reload` and running `run` again. You should see the change without entering the name a second time.

## The complete plugin

Now expand **the same plugin**. Replace the contents of the two files with the complete blocks in this section. Keep the same `id` and directory.

### Settings and commands in manifest.json

```json
{
  "id": "auxiliary/custom/greeter",
  "description": "Print a greeting in English or Spanish",
  "version": "1.0.0",
  "author": "Community",
  "entrypoint": "plugin.py:run",
  "options": [
    {
      "name": "NAME",
      "type": "string",
      "required": true,
      "description": "Person to greet"
    },
    {
      "name": "LANG",
      "type": "choice",
      "choices": ["en", "es"],
      "default": "en",
      "description": "Language of the greeting"
    },
    {
      "name": "COUNT",
      "type": "integer",
      "default": 1,
      "description": "Number of greetings, from 1 to 3"
    },
    {
      "name": "UPPERCASE",
      "type": "boolean",
      "default": false,
      "description": "Print the greeting in capital letters"
    }
  ],
  "commands": [
    {
      "name": "greet",
      "description": "Greet someone by name using the default language",
      "entrypoint": "plugin.py:greet"
    }
  ]
}
```

The `options` list now has four entries. You only need to enter `NAME` to get started. The `default` fields supply a language, one repetition and regular capitalization. The `commands` list adds a second way to say hello through `greet`.

### The three functions in plugin.py

```python
def greeting(name, lang):
    if lang == "es":
        return f"¡Hola, {name}!"
    return f"Hello, {name}!"


def run(ctx):
    name = ctx.get("NAME")
    count = ctx.get("COUNT")
    if count is None or not 1 <= count <= 3:
        raise ValueError("COUNT must be between 1 and 3")

    message = greeting(name, ctx.get("LANG"))
    if ctx.get("UPPERCASE"):
        message = message.upper()

    for _ in range(count):
        ctx.success(message)


def greet(ctx, argv):
    name = " ".join(argv).strip()
    if not name:
        raise ValueError('Usage: greet "Ada Lovelace"')
    ctx.success(greeting(name, ctx.get("LANG")))
```

1. **`greeting(name, lang)` builds the text.** With `es` it returns a Spanish greeting. Otherwise it returns an English greeting. `return` passes the text back to the function that asked for it. Both ways of greeting someone share this function.
2. **`run(ctx)` uses the module settings.** It reads `NAME` and `COUNT`. The condition rejects an empty count or a value outside the range of 1 to 3. `raise ValueError(...)` stops the operation with a message. If `UPPERCASE` is true, `.upper()` capitalizes the entire greeting. `range(count)` repeats the output and `_` indicates that the loop number goes unused.
3. **`greet(ctx, argv)` receives words from the console.** With `greet "Ada Lovelace"`, the list `argv` contains `["Ada Lovelace"]`. `" ".join(argv)` joins the words and `.strip()` removes whitespace from the ends. If the name is missing, the function shows how to use the command.

### Compare run and greet

Save the files and try this sequence.

```text
reload
use auxiliary/custom/greeter
info
set NAME "Ada Lovelace"
set LANG es
set COUNT 2
set UPPERCASE yes
show options
run
back
show commands
greet "Ada Lovelace"
```

`info` shows the plugin details and `show options` confirms the current values. Look for two identical messages in the output of `run`.

```text
[+] ¡HOLA, ADA LOVELACE!
[+] ¡HOLA, ADA LOVELACE!
```

`back` leaves the module and `show commands` confirms that `greet` is still available. The last command prints `[+] Hello, Ada Lovelace!`. Why did the language change?

| Feature | `run` | `greet "Ada Lovelace"` |
| --- | --- | --- |
| Function | `run(ctx)` | `greet(ctx, argv)` |
| Source of the name | The selected module's `NAME` setting. | The words in `argv`. |
| Language | `set LANG es` saved `es` in the session. | Every global command receives the plugin defaults. The default for `LANG` is `en`. |
| Validation | The console checks required settings before calling the function. | The function checks its own arguments. You can use it without selecting the module. |
| Result | The console also prints any return value from `run` other than `None`. | The console discards the return value. Use `ctx` to show the result. |

Choose the module route when you want reusable settings. A global command works well for a short task that takes its input on the same line.

## Options

### Manifest fields

| Field | Rule |
| --- | --- |
| `id` | Required and unique. Use at least two segments separated by `/`. Each starts with a letter from `a` to `z` and continues with lowercase letters, digits or `_`. |
| `description` | Text shown in search results. `search` checks both the ID and the description. |
| `version` and `author` | Details displayed by `info`. They default to `1.0.0` and `Community`. |
| `entrypoint` | Defaults to `plugin.py:run`. You can choose another file such as `messages.py:show` in the same directory. The filename without `.py` follows the rule for one ID segment. Match the capitalization of the Python function exactly. |
| `options` | List of settings. Defaults to an empty list. |
| `commands` | List of global commands. Each entry needs a `name` and an `entrypoint`. Its `description` appears in `show commands`. Names follow the rule for one ID segment. Avoid reserved names such as `help` or `run`. |

### How to declare a value

Each item in `options` needs a `name`. Use names such as `FULL_NAME`. Labsecurity converts names to uppercase, requires a valid Python identifier that does not start with `_` and rejects duplicates. For example, `name` and `NAME` refer to the same option.

| Field | What it controls |
| --- | --- |
| `type` | How the console converts the input. Defaults to `string`. |
| `description` | The explanation displayed in `show options`. |
| `required` | With `true`, `run` stops if the value is `None`. With `false`, the value can be missing. Defaults to `false`. |
| `default` | The initial value and the value restored by `unset`. It must be compatible with the type. If omitted, the option starts at `None`. |
| `choices` | List of permitted strings. A `choice` option requires at least one entry. |

### The six available types

The table includes two sample options, `PORT` and `PAGE`, that you would need to declare before using them. The greeting plugin uses the other four.

| Type | Example input | What Python receives |
| --- | --- | --- |
| `string` | `set NAME "Ada Lovelace"` | The text `"Ada Lovelace"` with surrounding whitespace removed. |
| `integer` | `set COUNT 2` | The integer `2`. The plugin decides whether that number makes sense for its task. |
| `boolean` | `set UPPERCASE yes` | `True` for `true`, `yes`, `1` or `on`. `False` for `false`, `no`, `0` or `off`. Capitalization does not matter. |
| `choice` | `set LANG es` | The string `"es"`. It must match an entry in `choices` exactly. |
| `port` | `set PORT 8080` | An integer from 1 through 65535 inclusive. |
| `url` | `set PAGE https://example.org` | Text with an HTTP or HTTPS scheme and a nonempty network location. Conversion only checks the format. |

**When validation happens.** The registry checks defaults when it reads the manifest. `set` tries to convert a value before saving it. That is why `set COUNT two` fails immediately and preserves the previous value. The command `set COUNT 5` saves a valid integer. The example's `run` function rejects 5 because we chose a limit of three greetings.

**How to restore a default.** With the plugin selected, `unset COUNT` restores `1` and `unset NAME` takes `NAME` back to `None`. An empty string such as `set NAME ""` also becomes `None`. Both `0` and `False` count as present values. `back` keeps your settings for the session. After `reload`, Labsecurity tries to convert each saved value using the current definition. Use `unset` to try a new `default` without closing the session.

## The context

Labsecurity creates a fresh `PluginContext` on every call. The short name `ctx` is a convention. You can use it directly without importing classes from the core.

| Expression | Effect |
| --- | --- |
| `ctx.plugin_id` | The ID of the plugin that is running. |
| `ctx.options` | A copy of the settings dictionary. Changing an entry in this copy leaves the console's settings intact. |
| `ctx.get("NAME")` | Reads the converted option. `ctx.get("name")` works too. |
| `ctx.get("LABEL", "Guest")` | Returns `"Guest"` if the key is absent. If the key exists with a value of `None`, you get `None`. |
| `ctx.info("Starting")` | Displays blue `[*]` for progress messages. |
| `ctx.success("Done")` | Displays green `[+]` for a successful result. |
| `ctx.warning("Using a default")` | Displays yellow `[!]` to flag a situation worth noting. |
| `ctx.error("Invalid value")` | Displays red `[-]`. Execution continues on the next line. |
| `ctx.print("Hello")` | Prints plain text without a prefix or Rich markup. |

To stop the operation, raise an exception such as `raise ValueError("COUNT must be between 1 and 3")`. The console reports the problem and prompts for another command. If you only call `ctx.error()` and the function finishes normally, you will also see `Module finished`.

## Other ways to start

### Install a folder that already contains a plugin

If you already created `greeter`, skip this step. To try a prepared copy in a clean project, extract the package in the project root. Check that `greeter/manifest.json` exists alongside the `plugins/` folder. Start Labsecurity from that root and enter these commands.

```text
plugin install ./greeter
use auxiliary/custom/greeter
set NAME "Ada Lovelace"
run
```

`plugin install` takes the **folder containing the manifest**. It uses the `id` to choose the destination under `plugins/`, validates the manifest and copies the files. It rejects folders containing symbolic links and destinations that already exist. Edit the installed copy for `reload` to pick up changes.

### Adapt a simple script

If you already have a Python function, try the adapter. Save this example as `welcome.py` next to `labsecurity.py`.

```python
def run(target):
    return f"Hello, {target}!"
```

Inside the console, enter the following commands.

```text
plugin import ./welcome.py welcome
use auxiliary/legacy/welcome
set TARGET "Grace Hopper"
run
```

You should see `Hello, Grace Hopper!`. The importer searches for a top-level `run` function, copies the file to `legacy_script.py` and creates an adapter that maps `TARGET` to the `target` argument. It also recognizes `PORT` for parameters such as `port`. If there are required parameters it cannot map, you will need to adapt the function. The original file stays intact.

### Split out a helper function

As `plugin.py` grows, you can move the entire `greeting` definition into `helpers.py` in the same folder. Replace that definition with this line at the top of `plugin.py`.

```python
from .helpers import greeting
```

The dot tells Python to look for `helpers` in the plugin's package. Save both files and enter `reload`. Discovery and reload read the manifest. Calling `run` or `greet` loads Python code, including any statements outside functions. A plugin shares Labsecurity's process and permissions. Review the code before running it.

### Practice adding an optional signature

Try adding one setting of your own. At the end of the full manifest's `options` list, add a comma after the `UPPERCASE` object and insert this final object before the closing square bracket.

```json
{"name": "SIGNATURE", "type": "string", "description": "Optional signature"}
```

Inside `run`, just after `message = greeting(name, ctx.get("LANG"))` and before the `UPPERCASE` check, insert these lines at the same indentation level as `message`.

```python
    signature = ctx.get("SIGNATURE")
    if signature:
        message = f"{message} — {signature}"
```

Save, enter `reload` and select the module. Try `set NAME Ada`, `set LANG es`, `unset COUNT`, `unset UPPERCASE`, `set SIGNATURE Labsecurity` and `run`. You should see `¡Hola, Ada! — Labsecurity`. Enter `unset SIGNATURE` and `run` again to remove the signature. The `greet` command stays the same because you added the signature only to `run`.

## Tests and troubleshooting

Try these checks on the complete version before sharing it. Start with `use auxiliary/custom/greeter` and a name configured.

| Check | Expected result |
| --- | --- |
| Enter `set LANG ES`. | The console rejects `ES` because the choices are `en` and `es`. |
| Enter `set COUNT 5` followed by `run`. | You see `COUNT must be between 1 and 3`. Use `unset COUNT` to restore a valid value. |
| Enter `unset NAME` followed by `run`. | You see `Required options missing: NAME`. Restore the name with `set NAME Ada`. |
| Enter `back` and then `greet` without arguments. | You see `Usage: greet "Ada Lovelace"`. With `greet Ada` you get `Hello, Ada!`. |

| Symptom | What to check |
| --- | --- |
| `search greeter` gives no results. | Enter `reload` and `plugins`. Check the location of `manifest.json`, double quotes, trailing commas, duplicate IDs and whether `plugin.py` exists. |
| `Unknown option NAME` | Use `info` to locate the selected plugin. Make sure you replaced the template manifest and entered `reload`. |
| `Missing function run in plugin.py` | The registry found the file. When loading it, the executor could not find a function with that name. Compare `entrypoint` with the `def` line. |
| The module appears, but `greet` fails or is missing from `show commands`. | Check the `commands` list, the function name and both parameters. Check `plugins` for a reserved or duplicate command name. |
| An older version still runs. | Check the location in `info`. Save the right copy and enter `reload`. If you changed a default value, try `unset` too. |

To follow the steps inside the console, see [Labsecurity architecture](https://github.com/dylanmeca/labsecurity/blob/main/docs/_pages/ARCHITECTURE.md).
