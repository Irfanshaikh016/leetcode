## 01. Easy

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/string-palindromic-ignoring-spaces4723/1?utm_source=chatgpt.com)

### Problem Description

**Task:** Given a string s, check if it is a palindrome sentence or not.A palindrome sentence is a sequence of characters, such as word, phrase, or series of symbols that reads the same backward as forward after converting all uppercase letters to lowercase and removing all non-alphanumeric characters (including spaces and punctuation).Examples:Input: s = "Too hot to hoot"

#### Examples

##### Example 1

- **Output:**
```text
true
```
- **Explanation:** If we remove all non-alphanumeric characters and convert all uppercase letters to lowercase, string s will become "abc01210cba" which is a palindrome.Input: s = "ABC $. def01ASDF"Output: falseExplanation: The processed string becomes "abcdef01asdf", which is not a palindrome.

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (1)

#### Solution 1 (Python)

- **Submitted:** 2026-12-05 12:15:13
- **Status:** Correct
- **Marks:** 2

```python
class Solution:
    def isPalinSent(self, s):
        i = 0
        j = len(s) - 1

        while i < j:
            if not s[i].isalnum():
                i += 1

            elif not s[j].isalnum():
                j -= 1

            elif s[i].lower() != s[j].lower():
                return False

            else:
                i += 1
                j -= 1

        return True
```

*Generated on: 12/5/2026, 12:15:29 PM*