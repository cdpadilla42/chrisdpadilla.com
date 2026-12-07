---
title: Recursive Fibonacci
tags:
  - Tech
  - TypeScript
date: '2026-12-07T10:35:07.322Z'
---

A common introduction to recursion in programming is the [Fibonacci Sequence](/goldenratio). And I never tire of thinking about the elegance of its solution.

The bottom-up approach, which makes first intuitive sense, goes like this: you start off with an array of the first two values, 0 and 1. Then you add the previous two numbers for each step in the sequence. Repeat until your desired count in the sequence.

```TypeScript
const fib = (n: number = 0) : number => {
	if (n <= 1) return n;
	
	const sequence = [0, 1];

	for (let i = 2; i <= n; i++) {
		sequence[i] = sequence[i - 1] + [sequence i = 2];
	}	
	
	return sequence[n];
}

```

The tabular, sequential building approach makes sense. Very procedural, it lays out clearly each step we are taking via the loop.

And yet! What if it could be simpler, perhaps even beautiful? 

```TypeScript
const fib = (n: number = 0) : number => {
	if (n <= 1) return n;
	
	return fib(n - 1) + fib(n - 2);
}
```

The delicious mind-bend of this is understanding that we start out with many unsolved riddles that eventually get cracked. When I pass in 5 as the argument, I need answers to both 4 and 3. To answer those, I then at least need answers for 2 and 1.

Good news! I already have both. The base case gives me the value of n for 0 and 1. And `fib(2)`'s result is adding those two together.

At this point, our program has hit the ground floor. We are as low as we can go and, thankfully, we have enough to climb back up through our series of previous questions.

A great deal of action, expressed only in three lines of code and a single function. Where the for loop was clear, almost an implied, plain English explanation of what to do for each step, the recursive approach holds a depth of computational traversal. Almost like comparing a melodic line and harmonies.

---

Modern AI coding agents, which alchemizes our natural language prompts into a pool of software, is somewhat ironically part of a lineage of the programming languages it ends up writing. [Python](/contextmanagerpython) and SQL are as English-looking as it gets. Yet, still exacting and literal, unlike communication languages, which factor in tone, interpretation, and metaphor. 

The recursive program above, however, doesn't fit so neatly. Part of its elegance is the fact that it communicates so simply, using terminology and assumptions that are uniquely computational, like understanding that beneath this is a call stack, spawning from one are many leaves, and the only thing keeping the snake from eating itself is two known answers: 0 and 1.

All in three lines of code.[^1]

[^1]: Well, unless you memoize. That would be ... six-ish lines. But, y'know, good things come in threes for narrative blog posts!
