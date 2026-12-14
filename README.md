Userscript to disable the lower resolution when tab not on focus on Twitch.

Firefox specific, Do this first (about:config):

In about:config.
Do a search for "media.suspend-bkgnd-video.enabled" and set it to false.
Optionally, "media.suspend-bkgnd-video.delay-ms" controls how long Firefox waits before suspending tab (default 10000). Raising it is a softer alternative to disabling.
