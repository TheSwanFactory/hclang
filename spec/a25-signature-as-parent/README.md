# a25: A Signature Is Its Closure's Parent

**Original aspiration:** A closure's `^` signature is its declared parent, so
defaults, overrides, type checks and walking all follow from ordinary lookup.

**Refined aspiration:** A closure's `^` signature is an ordinary frame linked as
its declared parent, so reading, printing, identity and walking follow from
ordinary lookup, while each call still reads the signature to place and check
its arguments.
