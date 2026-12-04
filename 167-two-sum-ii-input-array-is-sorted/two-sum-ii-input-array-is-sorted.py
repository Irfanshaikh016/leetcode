class Solution(object):
    def twoSum(self, numbers, target):
        i=0
        j=len(numbers)-1
        sum=numbers[i]+numbers[j]
        while i<j:
            sum=numbers[i]+numbers[j]
            if sum == target:
                return [i+1,j+1]
            elif sum < target:
                i+=1
            else :
                j-=1