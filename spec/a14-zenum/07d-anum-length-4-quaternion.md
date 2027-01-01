# a14-zenum / 07d — Length-4 quaternion case

`dir-product` now handles length 4 by Hamilton quaternion multiplication.

The formula is the standard one:

```
w' = aw*bw - ax*bx - ay*by - az*bz
x' = aw*bx + ax*bw + ay*bz - az*by
y' = aw*by - ax*bz + ay*bw + az*bx
z' = aw*bz + ax*by - ay*bx + az*bw
```

No other method was changed. The length of the direction array remains the sole dispatch key.

Witness: a pure unit `j` (direction `[0, 0, 1, 0]`) multiplied by itself yields direction `[-1000, 0, 0, 0]` after normalisation, as expected (`j*j = -1`).

Rank-2 witnesses from earlier notes continue to hold.
