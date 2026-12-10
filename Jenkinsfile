pipeline{
    agent { label "worker-node"}

    stages{
        stage('Code Checkout') {
            steps {
                echo 'Checking out code...'
                git url: "https://github.com/SachinC2003/AWS-practice-project.git", branch: "main"
            }
        }
        stage('Build') {
            steps {
                echo 'Building...'
            }
        }
        stage('Test') {
            steps {
                echo 'Testing...'
            }
        }
        stage('Deploy') {
            steps {
                echo 'Deploying...'
            }
        }
    }
}